Отдельное спасибо [YushisNoN](https://github.com/YushisNoN)!

# ChessLarperVision

Сервис для разбора завершённых шахматных партий. Укажи ник Chess.com или загрузи PGN, чтобы посмотреть статистику, найти ошибки и потренироваться на позициях из своих партий.

Stockfish показывает лучшие ходы и продолжения. Леви реагирует на ошибки и стреляет лазерами при взятиях. Оценки ходов и точность рассчитываются по собственным правилам и могут отличаться от Chess.com.

## Быстрый запуск

Из корня проекта запусти Docker Compose.

```sh
docker compose up -d --build
```

Открой [localhost:8080](http://localhost:8080). Пароль Chess.com не нужен. Локальная библиотека общая для всех пользователей экземпляра.

[Подробная инструкция](GUIDE.ru.md) · Python, FastAPI, SQLite, Stockfish, React, TypeScript и Nginx.

## English

Review completed games from a public Chess.com profile or a PGN file. Explore Stockfish lines, track your results and practise positions from your own mistakes. Run the Docker Compose command above and open [localhost:8080](http://localhost:8080). The interface and move explanations are in Russian.
