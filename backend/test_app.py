import pytest
from fastapi import HTTPException
import main
from engine import analyze

@pytest.mark.parametrize('contact,expected', [
    ('', 'ChessVision/1.0'),
    ('  ', 'ChessVision/1.0'),
    (' dev@example.org ', 'ChessVision/1.0 dev@example.org'),
    ('bad\r\nheader', 'ChessVision/1.0'),
])
def test_user_agent(monkeypatch, contact, expected):
    monkeypatch.setenv('CONTACT', contact)
    assert main.chess_headers()['User-Agent'] == expected

@pytest.fixture
def library(tmp_path,monkeypatch):
    monkeypatch.setenv('DB',str(tmp_path/'test.db'))
    main.init()
    return main.listing('demo')['games'][0]['id']

def test_import(library):
    u=main.Upload(pgn=main.DEMO)
    assert main.upload(u)==main.upload(u)
    assert len(main.listing('local')['games'])==1
    main.favorite(library)
    assert main.listing('demo')['games'][0]['favorite']==1
    assert main.game(library)['opening']=='Защита Филидора'

def test_unfinished(library):
    with pytest.raises(HTTPException):
        main.upload(main.Upload(pgn='1. e4 *'))

def test_engine():
    rows=analyze('1. f3 e5 2. g4 Qh4# 0-1',0,lambda n:None)
    assert len(rows)==4
    assert rows[-1]['best']=='Qh4#'
    assert rows[2]['tag']=='blunder'
    assert rows[1]['score']<0

def test_queue(library):
    main.queue(library,2)
    assert main.game(library)['level']==0
    with main.db() as c:
        c.execute('UPDATE games SET progress=100')
    main.queue(library,2)
    assert main.game(library)['level']==2
