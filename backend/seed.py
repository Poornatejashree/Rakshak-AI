import os
import sys
from datetime import datetime

# Add parent directory to path to allow importing app modules
sys.path.insert(0, os.path.abspath(os.path.dirname(__file__)))

from app.database import SessionLocal
from app.core.security import get_password_hash
from app.models.user import User, UserRole
from app.models.district import District
from app.models.police_station import PoliceStation
from app.models.crime_category import CrimeCategory
from app.models.crime_location import CrimeLocation
from app.models.fir import FIR
from app.models.victim import Victim
from app.models.suspect import Suspect
from app.models.evidence import Evidence
from app.models.investigation import Investigation
from app.models.vehicle import Vehicle
from app.models.weapon import Weapon
from app.models.financial_transaction import FinancialTransaction
from app.models.report import Report

def seed_all():
    db = SessionLocal()
    try:
        print("Clearing existing data...")
        # Clean existing records in reverse dependency order
        db.query(Report).delete()
        db.query(FinancialTransaction).delete()
        db.query(Weapon).delete()
        db.query(Vehicle).delete()
        db.query(Investigation).delete()
        db.query(Evidence).delete()
        db.query(Suspect).delete()
        db.query(Victim).delete()
        db.query(FIR).delete()
        db.query(CrimeLocation).delete()
        db.query(User).delete()
        db.query(CrimeCategory).delete()
        db.query(PoliceStation).delete()
        db.query(District).delete()
        db.commit()


        print("Seeding Districts (10)...")
        ka_districts = ["Bengaluru Urban", "Mysuru", "Belagavi", "Dharwad", "Dakshina Kannada", "Kalaburagi", "Shivamogga", "Ballari", "Tumakuru", "Udupi"]
        districts = []
        for i in range(1, 11):
            d = District(
                district_name=ka_districts[i - 1],
                state="Karnataka"
            )
            db.add(d)
            districts.append(d)
        db.commit()

        print("Seeding Police Stations (20)...")
        stations = []
        for i in range(1, 21):
            dist = districts[(i - 1) % 10]
            ps = PoliceStation(
                station_name=f"{dist.district_name} Police Station {i}",
                district_id=dist.district_id,
                station_code=f"PS-CODE-{i:03d}",
                latitude=12.9 + (i * 0.01),
                longitude=77.5 + (i * 0.01),
                contact_number=f"+91 98765 432{i:02d}"
            )
            db.add(ps)
            stations.append(ps)
        db.commit()

        print("Seeding Users/Officers (25)...")
        users = []
        for i in range(1, 26):
            role = UserRole.OFFICER.value
            if i in [1, 2]:
                role = UserRole.ADMIN.value
            elif i in [3, 4]:
                role = UserRole.ANALYST.value

            station = stations[(i - 1) % 20]
            u = User(
                full_name=f"Officer Name {i}",
                email=f"officer{i}@rakshak.gov",
                password_hash=get_password_hash("password123"),
                role=role,
                badge_number=f"BADGE-{i:04d}",
                station_id=station.station_id,
                phone=f"+91 99999 888{i:02d}",
                is_verified=True
            )
            db.add(u)
            users.append(u)
        db.commit()

        print("Seeding Crime Categories (8)...")
        categories_names = ["Homicide", "Robbery", "Assault", "Burglary", "Narcotics", "Cybercrime", "Kidnapping", "Fraud"]
        categories = []
        for name in categories_names:
            cat = CrimeCategory(
                category_name=name,
                description=f"Incidents related to {name} crimes"
            )
            db.add(cat)
            categories.append(cat)
        db.commit()

        print("Seeding Crime Locations (60)...")
        locations = []
        for i in range(1, 61):
            dist = districts[(i - 1) % 10]
            station = stations[(i - 1) % 20]
            loc = CrimeLocation(
                address=f"Street No {i}, Block {i}, {dist.district_name}",
                latitude=12.9 + (i * 0.005),
                longitude=77.5 + (i * 0.005),
                district_id=dist.district_id,
                police_station_id=station.station_id
            )
            db.add(loc)
            locations.append(loc)
        db.commit()

        print("Seeding FIRs (50)...")
        firs = []
        status_list = ["Active", "Closed", "Under Investigation", "Draft"]
        priority_list = ["Low", "Medium", "High", "Critical"]
        officers_list = [u for u in users if u.role in [UserRole.OFFICER.value, UserRole.ADMIN.value]]
        
        for i in range(1, 51):
            cat = categories[(i - 1) % 8]
            loc = locations[(i - 1) % 60]
            off = officers_list[(i - 1) % len(officers_list)]
            station = stations[(i - 1) % 20]
            
            fir = FIR(
                fir_number=f"FIR-{2026:04d}-{i:04d}",
                title=f"Incident case report: {cat.category_name} #{i}",
                description=f"Crime investigation report of {cat.category_name} occurring at Sector {i}. Case lead: {off.full_name}.",
                crime_datetime=datetime(2026, 6, (i % 28) + 1, 10, 30),
                status=status_list[i % len(status_list)],
                priority=priority_list[i % len(priority_list)],
                category_id=cat.category_id,
                location_id=loc.location_id,
                officer_id=off.user_id,
                station_id=station.station_id
            )
            db.add(fir)
            firs.append(fir)
        db.commit()

        print("Seeding Victims (120)...")
        victims = []
        for i in range(1, 121):
            fir = firs[(i - 1) % 50]
            v = Victim(
                fir_id=fir.fir_id,
                name=f"Victim Name {i}",
                gender="Male" if i % 2 == 0 else "Female",
                age=20 + (i % 50),
                phone=f"+91 88888 777{i:02d}",
                address=f"Victim Residence Address {i}"
            )
            db.add(v)
            victims.append(v)
        db.commit()

        print("Seeding Suspects (90)...")
        suspects = []
        wanted_statuses = ["Wanted", "Arrested", "Absconding", "Under Surveillance"]
        for i in range(1, 91):
            fir = firs[(i - 1) % 50]
            # Introduce some repeat offenders
            if i % 15 == 0:
                name = "Ram Singh"
            elif i % 15 == 5:
                name = "Vikram Aditya"
            else:
                name = f"Suspect Name {i}"

            s = Suspect(
                fir_id=fir.fir_id,
                name=name,
                alias=f"Alias {i}" if i % 3 == 0 else None,
                gender="Male" if i % 5 != 0 else "Female",
                age=18 + (i % 45),
                criminal_history="Previous convictions." if i % 4 == 0 else "No criminal record.",
                wanted_status=wanted_statuses[i % len(wanted_statuses)]
            )
            db.add(s)
            suspects.append(s)
        db.commit()

        print("Seeding Evidence (150)...")
        evidence_list = []
        evidence_types = ["Firearm", "Fingerprint", "Digital Data", "CCTV Footage", "Document", "DNA Sample"]
        evidence_statuses = ["Collected", "Analyzed", "In Court", "Released"]
        for i in range(1, 151):
            fir = firs[(i - 1) % 50]
            ev = Evidence(
                fir_id=fir.fir_id,
                type=evidence_types[i % len(evidence_types)],
                description=f"Evidence material log #{i}",
                storage_location=f"Locker #{i % 10 + 1}, Room B",
                chain_of_custody=f"Officer {i % 25 + 1} -> Analyst {i % 5 + 1}",
                status=evidence_statuses[i % len(evidence_statuses)]
            )
            db.add(ev)
            evidence_list.append(ev)
        db.commit()

        print("Seeding Investigations (50)...")
        investigations = []
        investigation_statuses = ["Open", "Closed", "Suspended"]
        for i in range(1, 51):
            fir = firs[i - 1]
            off = officers_list[(i - 1) % len(officers_list)]
            inv = Investigation(
                fir_id=fir.fir_id,
                lead_officer_id=off.user_id,
                start_date=datetime(2026, 6, (i % 28) + 1, 12, 0),
                end_date=datetime(2026, 7, (i % 28) + 1, 12, 0) if i % 3 == 0 else None,
                status=investigation_statuses[i % len(investigation_statuses)],
                remarks=f"Investigation case log #{i}"
            )
            db.add(inv)
            investigations.append(inv)
        db.commit()

        print("Seeding Vehicles (60)...")
        vehicles = []
        vehicle_types = ["Sedan", "SUV", "Motorcycle", "Hatchback", "Truck"]
        colors = ["Black", "White", "Silver", "Red", "Blue"]
        for i in range(1, 61):
            fir = firs[(i - 1) % 50]
            veh = Vehicle(
                fir_id=fir.fir_id,
                registration_number=f"KA-{i:02d}-AB-{i:04d}",
                vehicle_type=vehicle_types[i % len(vehicle_types)],
                brand="Hyundai" if i % 2 == 0 else "Maruti",
                model=f"Model {i}",
                color=colors[i % len(colors)]
            )
            db.add(veh)
            vehicles.append(veh)
        db.commit()

        print("Seeding Weapons (40)...")
        weapons = []
        weapon_types = ["Firearm", "Knife", "Blunt Object", "Explosive"]
        for i in range(1, 41):
            fir = firs[(i - 1) % 50]
            w = Weapon(
                fir_id=fir.fir_id,
                weapon_type=weapon_types[i % len(weapon_types)],
                serial_number=f"WPN-SN-{1000 + i}",
                description=f"Confiscated weapon #{i}"
            )
            db.add(w)
            weapons.append(w)
        db.commit()

        print("Seeding Financial Transactions (100)...")
        transactions = []
        transaction_types = ["Wire Transfer", "Cash", "Card", "Crypto"]
        for i in range(1, 101):
            fir = firs[(i - 1) % 50]
            t = FinancialTransaction(
                fir_id=fir.fir_id,
                transaction_type=transaction_types[i % len(transaction_types)],
                amount=1000.0 * i,
                currency="INR" if i % 5 != 0 else "USD",
                bank_name="HDFC Bank" if i % 2 == 0 else "ICICI Bank",
                account_number=f"ACC-{12345 + i}",
                remarks=f"Flagged transaction #{i}"
            )
            db.add(t)
            transactions.append(t)
        db.commit()

        print("Seeding Intelligence Reports (10)...")
        reports_seeded = []
        analysts = [u for u in users if u.role == UserRole.ANALYST.value]
        if not analysts:
            analysts = users
            
        classifications = ["Public", "Internal Only", "Confidential", "Secret"]
        statuses = ["Draft", "Pending Review", "Approved"]
        
        for i in range(1, 11):
            author = analysts[i % len(analysts)]
            rep = Report(
                title=f"Syndicate Crime Analysis Report #{i}",
                description=f"Detailed analytical intelligence assessment regarding organized network activity and geographical patterns, authored by Analyst {author.full_name}.",
                author_id=author.user_id,
                classification=classifications[i % len(classifications)],
                status=statuses[i % len(statuses)]
            )
            db.add(rep)
            reports_seeded.append(rep)
        db.commit()

        print("Successfully seeded all tables!")

        print("Synchronizing data to Neo4j...")
        try:
            from app.database_neo4j import neo4j_db
            neo4j_db.connect()
            from app.sync_neo4j import sync_sql_to_neo4j
            sync_res = sync_sql_to_neo4j(db)
            print(f"Neo4j sync status: {sync_res}")
        except Exception as ne:
            print(f"Warning: Could not sync to Neo4j database (is it offline?): {ne}")
        finally:
            try:
                neo4j_db.close()
            except Exception:
                pass

    except Exception as e:
        db.rollback()
        print(f"Error seeding database: {e}")
        raise e
    finally:
        db.close()

if __name__ == "__main__":
    seed_all()

