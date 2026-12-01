"""Run the local API with an event loop supported by Psycopg."""

import argparse
import asyncio
import sys

import uvicorn


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=8000)
    args = parser.parse_args()
    config = uvicorn.Config("app.main:app", host="127.0.0.1", port=args.port)

    if sys.platform == "win32":
        with asyncio.Runner(loop_factory=asyncio.SelectorEventLoop) as runner:
            try:
                runner.run(uvicorn.Server(config).serve())
            except KeyboardInterrupt:
                pass
    else:
        uvicorn.Server(config).run()


if __name__ == "__main__":
    main()
