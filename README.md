# Entry Hall Bot

A Discord bot that verifies users against message requirements, assigns roles, and logs activity in real time.

## Documentation

Project documentation is stored in [`docs/`](./docs/).
See the [documentation index](./docs/INDEX.md) for every document and a one-line summary of each.

## Run

Prerequisites: Node.js and the environment variables listed in [configuration](./docs/configuration.md).

```sh
npm install
# create a .env file with the required variables
npm run dev
```

### With Docker (Recommended)

```sh
docker build -t discord-bot .
docker run --env-file .env --name entry-hall-bot discord-bot
```
