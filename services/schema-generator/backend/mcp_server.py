#!/usr/bin/env python
"""MCP Server entry point for Property Schema Generator."""

import asyncio
import sys
import os

# Add the backend directory to Python path
backend_dir = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, backend_dir)

from app.mcp.server import mcp


if __name__ == "__main__":
    # Run the MCP server via stdio
    asyncio.run(mcp.run_stdio_async())