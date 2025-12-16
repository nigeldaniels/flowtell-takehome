"""
Centralized logging configuration for LangGraph Agent
"""
import logging

FORMAT = '[%(asctime)s %(filename)-15s:%(lineno)-4s] %(name)-24s %(levelname)s\t%(message)s'


def setup_logger(name: str) -> logging.Logger:
    """Setup and return a logger with the standard format"""
    logging.basicConfig(
        format=FORMAT,
        level=logging.INFO,
        datefmt='%Y-%m-%d %H:%M:%S'
    )
    return logging.getLogger(name)

