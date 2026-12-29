import os
import math
import chess
import chess.engine
import chess.pgn
import io

DEPTHS = [int(s) for s in os.getenv('DEPTHS','12,16,20').split(',')]
VALUES = [0,1,3,3,5,9,0]
BOOK = {}
for line in [
    'e4 e5 Nf3 d6 d4 Bg4', 'e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6',
    'e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6', 'e4 e5 Nf3 Nc6 Bc4 Nf6',
    'e4 c5 Nf3 d6 d4 cxd4 Nxd4', 'e4 c6 d4 d5', 'e4 e6 d4 d5',
    'd4 d5 c4 e6 Nc3 Nf6', 'd4 Nf6 c4 g6', 'd4 d5 Nf3 Nf6 Bf4',
    'e4 d5 exd5 Qxd5', 'c4 e5', 'Nf3 d5']:
    b = chess.Board()
    for token in line.split():
        b.push_san(token)
        BOOK[b.epd()] = True

def quality(score):
    return 1/(1+math.exp(-score/220))

def material(b, side):
    return sum(VALUES[p.piece_type]*(1 if p.color==side else -1) for p in b.piece_map().values())

def describe(b, move, pv, mate):
    side = b.turn
    c = b.copy()
    dst = move.to_square
    target = chess.square_name(dst)
    captured = c.is_capture(move)
    castle = c.is_castling(move)
    c.push(move)
    if c.is_checkmate():
        return 'Мат! Король под шахом, и у соперника нет ни одной защиты.'
    if mate and mate > 0:
        unit = 'ход' if mate==1 else 'хода' if mate in (2,3,4) else 'ходов'
        return f'Мат в {mate} {unit}. Вариант: ' + ' '.join(line(b,pv)) + '.'
    if castle:
        return 'Рокировка уводит короля с исходного поля и выводит ладью ближе к центру.'
    attacks = [chess.square_name(i) for i in c.attacks(dst) if c.color_at(i)==c.turn and c.piece_type_at(i)!=1]
    if len(attacks)>=2:
        return 'Двойное нападение на фигуры на ' + ' и '.join(attacks[:2]) + '.'
    pins = [chess.square_name(s) for s in c.attacks(dst) if c.color_at(s)==c.turn and c.is_pinned(c.turn,s) and not b.is_pinned(c.turn,s)]
    if pins:
        return 'Связка! Фигура на ' + pins[0] + ' теперь прикрывает своего короля.'
    if captured and not c.is_attacked_by(c.turn,dst):
        return f'Взятие на {target} выигрывает материал без немедленного ответного взятия на этом поле.'
    if captured:
        return f'Взятие на {target}. Проверь, чем соперник может ответить на размен.'
    if c.is_check():
        return 'Шах заставляет соперника немедленно заняться защитой короля.'
    if b.piece_type_at(move.from_square) in (2,3) and chess.square_rank(move.from_square) in (0,7):
        return f'Развитие фигуры на {target}. Она контролирует поля ' + ', '.join(chess.square_name(i) for i in list(c.attacks(dst))[:4]) + '.'
    if b.is_attacked_by(not side, move.from_square) and not c.is_attacked_by(not side,dst):
        return f'Фигура уходит из-под удара на безопасное поле {target}.'
    return f'После хода на {target} обрати внимание на ответ соперника в рассчитанном варианте.'

def line(b, pv):
    c = b.copy()
    result = []
    for move in pv[:6]:
        result.append(c.san(move))
        c.push(move)
    return result

def analyze(pgn, level, progress):
    game = chess.pgn.read_game(io.StringIO(pgn))
    b = game.board()
    moves = list(game.mainline_moves())
    rows = []
    with chess.engine.SimpleEngine.popen_uci(os.getenv('STOCKFISH','/usr/games/stockfish')) as engine:
        engine.configure({'Threads':int(os.getenv('THREADS',1)), 'Hash':int(os.getenv('HASH_MB',64))})
        limit = chess.engine.Limit(depth=DEPTHS[level], time=[.35,1.2,4][level])
        for i,m in enumerate(moves):
            side = b.turn
            infos = engine.analyse(b,limit,multipv=2)
            top = infos[0]
            pv = top['pv']
            best = pv[0]
            actual = next((x for x in infos if x['pv'][0]==m),None)
            if actual is None:
                actual = engine.analyse(b,limit,root_moves=[m])
            def score(info):
                return info['score'].pov(side).score(mate_score=10000)
            diff = max(0,quality(score(top))-quality(score(actual)))
            gap = 0 if len(infos)<2 else quality(score(top))-quality(score(infos[1]))
            mate = top['score'].pov(side).mate()
            after = b.copy()
            after.push(m)
            replies = actual['pv'][1:]
            sacrifice = False
            if replies and replies[0].to_square==m.to_square and after.is_capture(replies[0]):
                c = after.copy()
                c.push(replies[0])
                sacrifice = material(c,side)<=material(b,side)-2 and VALUES[b.piece_type_at(m.from_square)]>=3
            if len(infos)==1: tag='forced'
            elif after.epd() in BOOK: tag='book'
            elif m==best and sacrifice and score(top)>=-30 and not after.is_checkmate(): tag='brilliant'
            elif m==best and gap>.18: tag='great'
            elif m==best or diff<.001: tag='best'
            elif diff<.012: tag='excellent'
            elif diff<.04: tag='good'
            elif diff<.09: tag='inaccuracy'
            elif score(top)>160 and score(actual)<50 and score(actual)>-140: tag='miss'
            elif diff<.2: tag='mistake'
            else: tag='blunder'
            note = describe(b,best,pv,mate)
            if tag=='brilliant':
                note='Жертва на ' + chess.square_name(m.to_square) + '! ' + note
            if diff>=.04 and replies:
                response='Соперник может ответить ' + after.san(replies[0]) + '. '
                if after.san(replies[0]).endswith('#'):
                    response='Ты допускаешь мат в один ход — ' + after.san(replies[0]) + '. '
                elif after.is_capture(replies[0]) and not after.is_attacked_by(side,replies[0].to_square):
                    response='Соперник забирает материал ходом ' + after.san(replies[0]) + ' без немедленного размена. '
                note=response + 'Лучше ' + b.san(best) + '. ' + note
            pieces=sum(VALUES[p.piece_type] for p in b.piece_map().values() if p.piece_type!=1)
            phase=2 if pieces<=20 else 0 if i<20 else 1
            rows.append(dict(tag=tag, best=b.san(best), uci=best.uci(), note=note,
                phase=phase, reply=replies[0].uci() if replies else '',
                line=line(b,pv), played=line(b,actual['pv']), acc=round(100*math.exp(-4*diff),1),
                score=score(actual)*(1 if side else -1), mate=actual['score'].white().mate()))
            b.push(m)
            progress(int(100*(i+1)/len(moves)))
    return rows
