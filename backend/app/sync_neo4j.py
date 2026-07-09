import logging
from sqlalchemy.orm import Session
from app.models import (
    User, Suspect, Victim, FIR, Vehicle, FinancialTransaction, CrimeLocation
)
from app.database_neo4j import neo4j_db

logger = logging.getLogger("app.sync_neo4j")

def sync_sql_to_neo4j(db: Session) -> dict:
    """
    Synchronizes the relational database content (Postgres/SQLite) to Neo4j.
    Clears the existing graph to prevent duplication and populates it fresh.
    """
    logger.info("Starting Neo4j database synchronization...")
    
    # 1. Check if neo4j driver is active
    if not neo4j_db.driver:
        logger.warning("Neo4j driver is not connected. Skipping synchronization.")
        return {"status": "offline", "message": "Neo4j database is offline."}
        
    try:
        # Initialize driver connection if not verified
        try:
            neo4j_db.driver.verify_connectivity()
        except Exception:
            logger.warning("Re-connecting to Neo4j database...")
            neo4j_db.connect()
            if not neo4j_db.driver:
                return {"status": "offline", "message": "Neo4j database is offline."}

        with neo4j_db.driver.session() as session:
            # Clear all existing nodes and relationships
            logger.info("Clearing existing Neo4j graph data...")
            session.run("MATCH (n) DETACH DELETE n")
            
            # Create constraints for unique IDs
            session.run("CREATE CONSTRAINT IF NOT EXISTS FOR (p:Person) REQUIRE p.id IS UNIQUE")
            session.run("CREATE CONSTRAINT IF NOT EXISTS FOR (v:Victim) REQUIRE v.id IS UNIQUE")
            session.run("CREATE CONSTRAINT IF NOT EXISTS FOR (c:Crime) REQUIRE c.id IS UNIQUE")
            session.run("CREATE CONSTRAINT IF NOT EXISTS FOR (l:Location) REQUIRE l.id IS UNIQUE")
            session.run("CREATE CONSTRAINT IF NOT EXISTS FOR (vh:Vehicle) REQUIRE vh.id IS UNIQUE")
            session.run("CREATE CONSTRAINT IF NOT EXISTS FOR (ph:Phone) REQUIRE ph.id IS UNIQUE")
            session.run("CREATE CONSTRAINT IF NOT EXISTS FOR (ba:BankAccount) REQUIRE ba.id IS UNIQUE")
            
            # 2. Query data from SQL
            users = db.query(User).filter(User.is_active == True).all()
            suspects = db.query(Suspect).filter(Suspect.is_active == True).all()
            victims = db.query(Victim).filter(Victim.is_active == True).all()
            firs = db.query(FIR).filter(FIR.is_active == True).all()
            vehicles = db.query(Vehicle).filter(Vehicle.is_active == True).all()
            transactions = db.query(FinancialTransaction).filter(FinancialTransaction.is_active == True).all()
            locations = db.query(CrimeLocation).filter(CrimeLocation.is_active == True).all()
            
            # Count trackers
            nodes_created = 0
            edges_created = 0
            
            # Maps to keep track of created phone numbers & bank accounts
            created_phones = set()
            created_bank_accounts = set()
            
            # 3. Create Locations
            for loc in locations:
                session.run(
                    """
                    CREATE (l:Location {
                        id: $id,
                        address: $address,
                        latitude: $latitude,
                        longitude: $longitude,
                        label: $label
                    })
                    """,
                    id=f"loc_{loc.location_id}",
                    address=loc.address,
                    latitude=loc.latitude,
                    longitude=loc.longitude,
                    label=loc.address
                )
                nodes_created += 1
                
            # 4. Create Crimes (Incidents)
            for fir in firs:
                session.run(
                    """
                    CREATE (c:Crime:Incident {
                        id: $id,
                        fir_number: $fir_number,
                        title: $title,
                        description: $description,
                        crime_datetime: $crime_datetime,
                        status: $status,
                        priority: $priority,
                        label: $label,
                        type: 'Incident',
                        val: 24
                    })
                    """,
                    id=f"inc_{fir.fir_id}",
                    fir_number=fir.fir_number,
                    title=fir.title,
                    description=fir.description,
                    crime_datetime=str(fir.crime_datetime),
                    status=fir.status,
                    priority=fir.priority,
                    label=fir.fir_number
                )
                nodes_created += 1
                
                # Relate Crime to Location
                session.run(
                    """
                    MATCH (c:Crime {id: $crime_id}), (l:Location {id: $location_id})
                    CREATE (c)-[:OCCURRED_AT]->(l)
                    """,
                    crime_id=f"inc_{fir.fir_id}",
                    location_id=f"loc_{fir.location_id}"
                )
                edges_created += 1
                
            # 5. Create Person (Officers)
            for user in users:
                user_id = f"u_{user.user_id}"
                session.run(
                    """
                    CREATE (p:Person:Officer {
                        id: $id,
                        name: $name,
                        email: $email,
                        role: $role,
                        badge_number: $badge_number,
                        phone: $phone,
                        type: 'Officer',
                        label: $name,
                        status: 'Active',
                        val: 20
                    })
                    """,
                    id=user_id,
                    name=user.full_name,
                    email=user.email,
                    role=user.role,
                    badge_number=user.badge_number,
                    phone=user.phone or ""
                )
                nodes_created += 1
                
                # Extract and relate Phone if exists
                if user.phone:
                    phone_val = user.phone.strip()
                    if phone_val:
                        phone_id = f"p_{phone_val.replace(' ', '').replace('+', '').replace('-', '')}"
                        if phone_id not in created_phones:
                            session.run(
                                """
                                CREATE (ph:Phone {
                                    id: $id,
                                    phone_number: $phone_number,
                                    type: 'Phone',
                                    label: $phone_number,
                                    status: 'Active',
                                    val: 16
                                })
                                """,
                                id=phone_id,
                                phone_number=phone_val
                            )
                            created_phones.add(phone_id)
                            nodes_created += 1
                        
                        session.run(
                            """
                            MATCH (p:Person {id: $person_id}), (ph:Phone {id: $phone_id})
                            CREATE (p)-[:HAS_PHONE]->(ph)
                            """,
                            person_id=user_id,
                            phone_id=phone_id
                        )
                        edges_created += 1
                        
            # 6. Create Person (Suspects)
            suspect_fir_map = {} # Maps suspect_id -> fir_id for relationship linking
            for suspect in suspects:
                sus_id = f"s_{suspect.suspect_id}"
                suspect_fir_map[sus_id] = suspect.fir_id
                
                # Map wanted_status to a frontend visual status: "Active" | "Surveillance" | "Custody"
                status_mapping = {
                    "Wanted": "Active",
                    "Arrested": "Custody",
                    "Absconding": "Active",
                    "Under Surveillance": "Surveillance"
                }
                status_val = status_mapping.get(suspect.wanted_status, "Active")
                
                session.run(
                    """
                    CREATE (p:Person:Suspect {
                        id: $id,
                        name: $name,
                        alias: $alias,
                        gender: $gender,
                        age: $age,
                        criminal_history: $criminal_history,
                        wanted_status: $wanted_status,
                        type: 'Suspect',
                        label: $name,
                        status: $status,
                        val: 26
                    })
                    """,
                    id=sus_id,
                    name=suspect.name,
                    alias=suspect.alias or "",
                    gender=suspect.gender or "",
                    age=suspect.age or 0,
                    criminal_history=suspect.criminal_history or "",
                    wanted_status=suspect.wanted_status,
                    status=status_val
                )
                nodes_created += 1
                
                # Generate a burner phone for suspects to make the graph communications interesting
                # Suspect phone number is generated dynamically based on suspect_id
                phone_val = f"+91 98860 {10000 + suspect.suspect_id:05d}"
                phone_id = f"p_{phone_val.replace(' ', '').replace('+', '').replace('-', '')}"
                if phone_id not in created_phones:
                    session.run(
                        """
                        CREATE (ph:Phone {
                            id: $id,
                            phone_number: $phone_number,
                            type: 'Phone',
                            label: $phone_number,
                            status: 'Active',
                            val: 16
                        })
                        """,
                        id=phone_id,
                        phone_number=phone_val
                    )
                    created_phones.add(phone_id)
                    nodes_created += 1
                
                session.run(
                    """
                    MATCH (p:Person {id: $person_id}), (ph:Phone {id: $phone_id})
                    CREATE (p)-[:HAS_PHONE]->(ph)
                    """,
                    person_id=sus_id,
                    phone_id=phone_id
                )
                edges_created += 1
                
                # Relate Suspect to Crime
                session.run(
                    """
                    MATCH (p:Person {id: $person_id}), (c:Crime {id: $crime_id})
                    CREATE (p)-[:INVOLVED_IN {type: 'Involvement', weight: 4}]->(c)
                    """,
                    person_id=sus_id,
                    crime_id=f"inc_{suspect.fir_id}"
                )
                edges_created += 1
                
            # 7. Create Victims
            for victim in victims:
                vic_id = f"v_{victim.victim_id}"
                session.run(
                    """
                    CREATE (v:Victim {
                        id: $id,
                        name: $name,
                        gender: $gender,
                        age: $age,
                        phone: $phone,
                        address: $address,
                        type: 'Victim',
                        label: $name,
                        status: 'Active',
                        val: 15
                    })
                    """,
                    id=vic_id,
                    name=victim.name,
                    gender=victim.gender or "",
                    age=victim.age or 0,
                    phone=victim.phone or "",
                    address=victim.address or ""
                )
                nodes_created += 1
                
                # Relate Victim to Phone
                if victim.phone:
                    phone_val = victim.phone.strip()
                    if phone_val:
                        phone_id = f"p_{phone_val.replace(' ', '').replace('+', '').replace('-', '')}"
                        if phone_id not in created_phones:
                            session.run(
                                """
                                CREATE (ph:Phone {
                                    id: $id,
                                    phone_number: $phone_number,
                                    type: 'Phone',
                                    label: $phone_number,
                                    status: 'Active',
                                    val: 16
                                })
                                """,
                                id=phone_id,
                                phone_number=phone_val
                            )
                            created_phones.add(phone_id)
                            nodes_created += 1
                        
                        session.run(
                            """
                            MATCH (v:Victim {id: $vic_id}), (ph:Phone {id: $phone_id})
                            CREATE (v)-[:HAS_PHONE]->(ph)
                            """,
                            vic_id=vic_id,
                            phone_id=phone_id
                        )
                        edges_created += 1
                
                # Relate Victim to Crime
                session.run(
                    """
                    MATCH (v:Victim {id: $vic_id}), (c:Crime {id: $crime_id})
                    CREATE (v)-[:VICTIM_OF {type: 'Involvement', weight: 2}]->(c)
                    """,
                    vic_id=vic_id,
                    crime_id=f"inc_{victim.fir_id}"
                )
                edges_created += 1
                
            # 8. Create Vehicles
            for veh in vehicles:
                veh_id = f"veh_{veh.vehicle_id}"
                label_text = f"{veh.brand} {veh.model} ({veh.registration_number})" if veh.brand else veh.registration_number
                session.run(
                    """
                    CREATE (vh:Vehicle {
                        id: $id,
                        registration_number: $registration_number,
                        vehicle_type: $vehicle_type,
                        brand: $brand,
                        model: $model,
                        color: $color,
                        type: 'Vehicle',
                        label: $label,
                        status: 'Active',
                        val: 18
                    })
                    """,
                    id=veh_id,
                    registration_number=veh.registration_number,
                    vehicle_type=veh.vehicle_type,
                    brand=veh.brand or "",
                    model=veh.model or "",
                    color=veh.color or "",
                    label=label_text
                )
                nodes_created += 1
                
                # Relate Vehicle to Crime
                session.run(
                    """
                    MATCH (vh:Vehicle {id: $veh_id}), (c:Crime {id: $crime_id})
                    CREATE (vh)-[:INVOLVED_IN {type: 'Involvement', weight: 3}]->(c)
                    """,
                    veh_id=veh_id,
                    crime_id=f"inc_{veh.fir_id}"
                )
                edges_created += 1
                
                # Also link suspect in same case as owner
                session.run(
                    """
                    MATCH (s:Person:Suspect)-[:INVOLVED_IN]->(c:Crime)<-[:INVOLVED_IN]-(vh:Vehicle {id: $veh_id})
                    CREATE (s)-[:OWNERSHIP {type: 'Ownership', weight: 3}]->(vh)
                    """,
                    veh_id=veh_id
                )
                edges_created += 1
                
            # 9. Create Bank Accounts & Transactions
            for tx in transactions:
                if not tx.account_number:
                    continue
                acc_num = tx.account_number.strip()
                if not acc_num:
                    continue
                
                bank_id = f"bank_{acc_num}"
                bank_lbl = f"{tx.bank_name or 'Bank'} ...{acc_num[-4:] if len(acc_num) >= 4 else acc_num}"
                
                if bank_id not in created_bank_accounts:
                    session.run(
                        """
                        CREATE (ba:BankAccount {
                            id: $id,
                            account_number: $account_number,
                            bank_name: $bank_name,
                            type: 'BankAccount',
                            label: $label,
                            status: 'Active',
                            val: 22
                        })
                        """,
                        id=bank_id,
                        account_number=acc_num,
                        bank_name=tx.bank_name or "",
                        label=bank_lbl
                    )
                    created_bank_accounts.add(bank_id)
                    nodes_created += 1
                    
                # Link Bank Account to Crime Incident
                session.run(
                    """
                    MATCH (ba:BankAccount {id: $bank_id}), (c:Crime {id: $crime_id})
                    MERGE (ba)-[r:TRANSACTED_IN {type: 'Financial'}]->(c)
                    ON CREATE SET r.weight = 3, r.amount = $amount
                    ON MATCH SET r.amount = r.amount + $amount
                    """,
                    bank_id=bank_id,
                    crime_id=f"inc_{tx.fir_id}",
                    amount=tx.amount
                )
                edges_created += 1
                
                # Link Suspect in the same case to Bank Account
                session.run(
                    """
                    MATCH (s:Person:Suspect)-[:INVOLVED_IN]->(c:Crime {id: $crime_id}), (ba:BankAccount {id: $bank_id})
                    MERGE (s)-[r:FINANCIAL {type: 'Financial'}]->(ba)
                    ON CREATE SET r.weight = 4, r.amount = $amount
                    ON MATCH SET r.amount = r.amount + $amount
                    """,
                    bank_id=bank_id,
                    crime_id=f"inc_{tx.fir_id}",
                    amount=tx.amount
                )
                edges_created += 1
                
            # 10. Generate Co-accused relationships & communication links
            # Link suspects that are co-accused in the same incident
            session.run(
                """
                MATCH (s1:Person:Suspect)-[:INVOLVED_IN]->(c:Crime)<-[:INVOLVED_IN]-(s2:Person:Suspect)
                WHERE s1.id < s2.id
                CREATE (s1)-[:ASSOCIATED_WITH {type: 'Association', weight: 4}]->(s2)
                """
            )
            
            # Simulate direct hierarchy: if there is an "Active" suspect and "Custody" suspect, draw Command relationship
            session.run(
                """
                MATCH (s1:Person:Suspect {status: 'Active'})-[:ASSOCIATED_WITH]-(s2:Person:Suspect {status: 'Custody'})
                CREATE (s1)-[:COMMAND {type: 'Command', weight: 5}]->(s2)
                """
            )
            
            # Link their phone numbers with simulated phone call communications
            session.run(
                """
                MATCH (s1:Person:Suspect)-[:HAS_PHONE]->(ph1:Phone), (s2:Person:Suspect)-[:HAS_PHONE]->(ph2:Phone)
                MATCH (s1)-[:ASSOCIATED_WITH]-(s2)
                WHERE ph1.id < ph2.id
                CREATE (ph1)-[:COMMUNICATED_WITH {type: 'Communication', weight: 3}]->(ph2)
                """
            )
            
            # Double check: connect Officers to Crime
            for fir in firs:
                if fir.officer_id:
                    session.run(
                        """
                        MATCH (o:Person:Officer {id: $off_id}), (c:Crime {id: $crime_id})
                        MERGE (o)-[:INVESTIGATES {type: 'Association', weight: 3}]->(c)
                        """,
                        off_id=f"u_{fir.officer_id}",
                        crime_id=f"inc_{fir.fir_id}"
                    )
                    edges_created += 1
                    
            logger.info(f"Synchronization complete. Created {nodes_created} nodes and {edges_created} edges.")
            return {
                "status": "success",
                "nodes_created": nodes_created,
                "edges_created": edges_created
            }
            
    except Exception as e:
        logger.error(f"Error executing Neo4j synchronization: {e}")
        return {"status": "error", "message": str(e)}
