from sqlalchemy import inspect
from database import engine, Base
import models

print("Initializing CampusSync database...")

Base.metadata.create_all(bind=engine)

inspector = inspect(engine)
tables = inspector.get_table_names()

print("\nDatabase tables:")

for table in sorted(tables):
    print(f"  - {table}")

print(f"\nTotal tables found: {len(tables)}")
print("CampusSync database initialized successfully!")