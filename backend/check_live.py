"""Optional public API integration check in a disposable database."""
import os
import tempfile
import httpx
import main

with tempfile.TemporaryDirectory() as temp:
    os.environ['DB']=temp+'/sample.db'
    main.init()
    client=httpx.Client(timeout=40)
    base='https://api.chess.com/pub/player/hikaru'
    archive=base+'/games/2024/01'
    def sample(req):
        response=client.send(req)
        response.raise_for_status()
        data=response.json()
        if req.url.path.endswith('/archives'):
            assert archive in data['archives']
            data['archives']=[archive]
        elif req.url.path.endswith('/2024/01'):
            data['games']=data['games'][:5]
        return httpx.Response(200,json=data)
    original=httpx.Client
    try:
        httpx.Client=lambda **kwargs:original(transport=httpx.MockTransport(sample),**kwargs)
        main.lock.acquire()
        main.sync('hikaru')
        library=main.listing('hikaru')
        print(library['status'],len(library['games']))
        assert library['status']=='Обновлено' and library['games']
        game=main.game(library['games'][0]['id'])
        print(game['white'],game['black'],game['mode'],game['opening'])
        assert game['clocks']
    finally:
        httpx.Client=original
        client.close()
