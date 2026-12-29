import hashlib
import logging
import io
import json
import os
import re
import sqlite3
import threading
import time
from contextlib import asynccontextmanager, contextmanager
from datetime import datetime, timezone

import chess.pgn
import httpx
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field
from engine import analyze

DEMO = """[Event "Opera Game"]
[White "Пол Морфи"]
[Black "Герцог Брауншвейгский и граф Изуар"]
[Date "1858.11.02"]
[Result "1-0"]

1. e4 e5 2. Nf3 d6 3. d4 Bg4 4. dxe5 Bxf3 5. Qxf3 dxe5 6. Bc4 Nf6
7. Qb3 Qe7 8. Nc3 c6 9. Bg5 b5 10. Nxb5 cxb5 11. Bxb5+ Nbd7
12. O-O-O Rd8 13. Rxd7 Rxd7 14. Rd1 Qe6 15. Bxd7+ Nxd7 16. Qb8+ Nxb8 17. Rd8# 1-0"""

@contextmanager
def db():
    conn=sqlite3.connect(os.getenv('DB','chess.db'),timeout=15)
    conn.row_factory=sqlite3.Row
    try:
        with conn:
            yield conn
    finally:
        conn.close()

def summary(rows):
    result=[]
    for side in (0,1):
        part=rows[side::2]
        def mean(items):
            return round(sum(items)/len(items),1) if items else None
        result.append(dict(acc=mean([r['acc'] for r in part]),
            phases=[mean([r['acc'] for r in part if r.get('phase')==j]) for j in range(3)],
            tags=[r['tag'] for r in part]))
    return json.dumps(result)

def init():
    with db() as c:
        c.executescript("""
        PRAGMA journal_mode=WAL;
        CREATE TABLE IF NOT EXISTS games (
          id TEXT PRIMARY KEY, owner TEXT, date TEXT, meta TEXT, pgn TEXT,
          level INTEGER DEFAULT -1, progress INTEGER DEFAULT -1, report TEXT, favorite INTEGER DEFAULT 0);
        CREATE INDEX IF NOT EXISTS by_owner ON games(owner,date);
        CREATE TABLE IF NOT EXISTS profiles (name TEXT PRIMARY KEY, data TEXT, status TEXT, updated REAL);
        CREATE TABLE IF NOT EXISTS cache (url TEXT PRIMARY KEY);
        UPDATE profiles SET status='Синхронизация прервана' WHERE status LIKE 'Загрузка%';
        """)
        if 'metrics' not in [r['name'] for r in c.execute('PRAGMA table_info(games)')]:
            c.execute('ALTER TABLE games ADD COLUMN metrics TEXT')
            c.execute("UPDATE games SET progress=0 WHERE owner='demo'")
            for row in c.execute('SELECT id, report FROM games WHERE report IS NOT NULL'):
                c.execute('UPDATE games SET metrics=? WHERE id=?',(summary(json.loads(row['report'])),row['id']))
        gid=insert(c,'demo',chess.pgn.read_game(io.StringIO(DEMO)),{'time_class':'Классика'})
        c.execute('UPDATE games SET level=0,progress=0 WHERE id=? AND level=-1',(gid,))

def insert(c,owner,g,raw=None):
    raw=raw or {}
    h=g.headers
    if g.errors or h['Result'] not in ('1-0','0-1','1/2-1/2') or g.board().fen()!=chess.STARTING_FEN or not g.variations:
        raise ValueError('Нужна завершённая партия из стандартной начальной позиции')
    pgn=g.accept(chess.pgn.StringExporter(headers=True,variations=False,comments=False))
    gid=hashlib.sha256((owner+str(raw.get('url') or pgn)).encode()).hexdigest()[:24]
    date=h.get('UTCDate',h['Date']).replace('.','-')
    if raw.get('end_time'):
        date=datetime.fromtimestamp(raw['end_time'],timezone.utc).isoformat()
    eco=h.get('ECOUrl') or raw.get('eco','')
    opening=eco.split('/')[-1].replace('-',' ') or h.get('Opening',h.get('ECO',''))
    if owner=='demo': opening='Защита Филидора'
    clocks=[]
    for node in g.mainline():
        clocks.append(node.clock())
    if len(clocks)>800: raise ValueError('Слишком длинная партия')
    meta=dict(white=h['White'],black=h['Black'],wr=h.get('WhiteElo',''),br=h.get('BlackElo',''),
        result=h['Result'],mode=raw.get('time_class','PGN'),opening=opening,control=h.get('TimeControl',''),
        url=raw.get('url',''),clocks=clocks,reason=[raw.get(x,{}).get('result') for x in ('white','black')])
    c.execute('INSERT OR IGNORE INTO games(id,owner,date,meta,pgn) VALUES(?,?,?,?,?)',(gid,owner,date,json.dumps(meta),pgn))
    return gid

def process():
    while True:
        with db() as c:
            row=c.execute('SELECT * FROM games WHERE progress BETWEEN 0 AND 99 ORDER BY progress DESC,rowid LIMIT 1').fetchone()
        if not row:
            time.sleep(.5)
            continue
        def progress(n):
            with db() as c:
                c.execute('UPDATE games SET progress=? WHERE id=?',(min(99,n),row['id']))
        try:
            report=analyze(row['pgn'],row['level'],progress)
            with db() as c:
                c.execute('UPDATE games SET report=?, metrics=?, progress=100 WHERE id=?',(json.dumps(report),summary(report),row['id']))
        except Exception:
            import traceback
            traceback.print_exc()
            progress(-2)

@asynccontextmanager
async def lifespan(app):
    init()
    threading.Thread(target=process,daemon=True).start()
    yield

app=FastAPI(lifespan=lifespan)
lock=threading.Lock()

def status(name,msg,data=None):
    with db() as c:
        c.execute("""INSERT INTO profiles VALUES(?,?,?,?) ON CONFLICT(name) DO UPDATE SET
        status=excluded.status,data=coalesce(excluded.data,data),updated=excluded.updated""",
        (name,json.dumps(data) if data else None,msg,time.time()))

def chess_headers():
    contact = os.getenv('CONTACT', '').strip()
    if not contact.isascii() or not contact.isprintable():
        contact = ''
    return {'User-Agent': 'ChessVision/1.0' + (' ' + contact if contact else '')}

def sync(name):
    try:
        with httpx.Client(headers=chess_headers(),timeout=25,follow_redirects=True) as client:
            base='https://api.chess.com/pub/player/'+name
            def get(url):
                for delay in (1,3,6):
                    r=client.get(url)
                    if r.status_code!=429: break
                    time.sleep(delay)
                r.raise_for_status()
                return r.json()
            person=get(base)
            stats=get(base+'/stats')
            urls=get(base+'/games/archives')['archives'][::-1]
            status(name,'Загрузка архива',dict(person=person,stats=stats))
            for i,url in enumerate(urls):
                if not url.startswith('https://api.chess.com/pub/player/'): continue
                with db() as c:
                    if c.execute('SELECT 1 FROM cache WHERE url=?',(url,)).fetchone(): continue
                status(name,f'Загрузка архива {i+1} / {len(urls)}')
                games=get(url)['games']
                for raw in games:
                    if raw.get('rules')!='chess' or not raw.get('pgn'): continue
                    try:
                        game=chess.pgn.read_game(io.StringIO(raw['pgn']))
                        with db() as c: insert(c,name,game,raw)
                    except (ValueError,KeyError,AttributeError): continue
                if i>=2:
                    with db() as c: c.execute('INSERT OR IGNORE INTO cache VALUES(?)',(url,))
            status(name,'Обновлено')
    except httpx.HTTPStatusError as exc:
        code=exc.response.status_code
        status(name,'Игрок не найден' if code==404 else f'Ошибка Chess.com ({code})')
    except httpx.TimeoutException:
        status(name,'Chess.com не ответил вовремя. Повтори обновление.')
    except httpx.NetworkError:
        logging.exception('Chess.com network failure')
        status(name,'Не удалось подключиться к Chess.com из контейнера.')
    except Exception:
        logging.exception('Chess.com sync failed')
        status(name,'Внутренняя ошибка импорта. Подробности в журнале backend.')
    finally:
        lock.release()

@app.post('/api/sync/{name}')
def start(name:str):
    name=name.lower()
    if not re.fullmatch('[a-z0-9_-]{2,50}',name) or name in ('demo','local'):
        raise HTTPException(400,'Проверь никнейм')
    if not lock.acquire(False): raise HTTPException(409,'Уже идёт обновление')
    status(name,'Загрузка профиля')
    threading.Thread(target=sync,args=(name,),daemon=True).start()
    return name

class Upload(BaseModel):
    pgn:str=Field(max_length=900000)

@app.post('/api/import')
def upload(data:Upload):
    stream=io.StringIO(data.pgn)
    ids=[]
    with db() as c:
        for _ in range(100):
            try:
                g=chess.pgn.read_game(stream)
                if not g: break
                ids.append(insert(c,'local',g))
            except (ValueError,KeyError,IndexError,RecursionError):
                raise HTTPException(400,'Проверь PGN, ходы и результат завершённой партии')
    if not ids: raise HTTPException(400,'Партии не найдены')
    return ids

@app.get('/api/list/{owner}')
def listing(owner:str):
    with db() as c:
        p=c.execute('SELECT * FROM profiles WHERE name=?',(owner,)).fetchone()
        games=[]
        for row in c.execute('SELECT id,meta,date,progress,favorite,metrics FROM games WHERE owner=? ORDER BY date DESC',(owner,)):
            meta=json.loads(row['meta'])
            meta.pop('clocks')
            metrics=json.loads(row['metrics'] or '[]')
            games.append(dict(meta,id=row['id'],date=row['date'],progress=row['progress'],favorite=row['favorite'],metrics=metrics))
        return dict(games=games,status=p['status'] if p else '',updated=p['updated'] if p else 0,
            profile=json.loads(p['data']) if p and p['data'] else {})

@app.get('/api/game/{gid}')
def game(gid:str):
    with db() as c:
        r=c.execute('SELECT * FROM games WHERE id=?',(gid,)).fetchone()
        if not r: raise HTTPException(404,'Партия не найдена')
        return dict(json.loads(r['meta']),id=gid,pgn=r['pgn'],date=r['date'],level=r['level'],
            progress=r['progress'],rows=json.loads(r['report'] or '[]'))

@app.post('/api/game/{gid}/analyze')
def queue(gid:str,level:int=1):
    if level not in range(3): raise HTTPException(400,'Неизвестный режим')
    with db() as c:
        c.execute('UPDATE games SET progress=0,level=? WHERE id=? AND (progress<0 OR (progress=100 AND level<?))',(level,gid,level))

@app.post('/api/game/{gid}/favorite')
def favorite(gid:str):
    with db() as c:
        c.execute('UPDATE games SET favorite=1-favorite WHERE id=?',(gid,))
