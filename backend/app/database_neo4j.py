import logging
from typing import Generator, Optional
from neo4j import GraphDatabase, Session
from app.config import settings

logger = logging.getLogger("app.database_neo4j")

class Neo4jConnection:
    def __init__(self):
        self.driver = None

    def connect(self) -> None:
        """
        Attempts to initialize the Neo4j driver and verify connectivity.
        Runs gracefully without crashing startup if the database is offline.
        """
        try:
            self.driver = GraphDatabase.driver(
                settings.NEO4J_URI,
                auth=(settings.NEO4J_USER, settings.NEO4J_PASSWORD)
            )
            # Verify the connection works
            self.driver.verify_connectivity()
            logger.info("Successfully established connection to Neo4j database.")
        except Exception as e:
            logger.warning(
                f"Could not connect to Neo4j database (running in offline fallback mode): {e}"
            )
            self.driver = None

    def close(self) -> None:
        """
        Closes the Neo4j driver connection.
        """
        if self.driver:
            self.driver.close()
            logger.info("Closed Neo4j driver connection.")

    def get_session(self) -> Generator[Session, None, None]:
        """
        Yields a Neo4j session if connected, otherwise raises RuntimeError.
        """
        if not self.driver:
            raise RuntimeError("Neo4j driver is not connected. Database is offline or unconfigured.")
        
        session = self.driver.session()
        try:
            yield session
        finally:
            session.close()

# Singleton Instance
neo4j_db = Neo4jConnection()
