FROM python:3.12-slim-bookworm
RUN apt-get update && apt-get install -y --no-install-recommends stockfish ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
RUN mkdir /data && chown 10001 /data
USER 10001
ENV DB=/data/chess.db PYTHONDONTWRITEBYTECODE=1
COPY . .
CMD ["uvicorn","main:app","--host","0.0.0.0","--port","8000"]
