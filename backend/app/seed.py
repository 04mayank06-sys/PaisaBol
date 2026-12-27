from datetime import date
from app.database import SessionLocal, engine, Base
from app import models

# Ensure tables are created in Supabase first
Base.metadata.create_all(bind=engine)

def seed():
    db = SessionLocal()
    try:
        # 1. Ensure Demo User exists
        user = db.query(models.User).filter(models.User.email == "demo@paisabol.app").first()
        if not user:
            user = models.User(
                name="Garv Rajput",
                email="demo@paisabol.app",
                preferred_language="hi-IN"
            )
            db.add(user)
            db.commit()
            db.refresh(user)

        print(f"User ID: {user.id} ({user.name})")

        # Clear existing demo transactions & budgets to prevent duplicate stacking
        db.query(models.Transaction).filter(models.Transaction.user_id == user.id).delete()
        db.query(models.Budget).filter(models.Budget.user_id == user.id).delete()
        db.commit()

        # 2. Add Realistic Budgets for Current Month
        budgets = [
            models.Budget(user_id=user.id, category="food", monthly_limit=6000.0, month="2026-01"),
            models.Budget(user_id=user.id, category="transport", monthly_limit=3000.0, month="2026-01"),
            models.Budget(user_id=user.id, category="shopping", monthly_limit=5000.0, month="2026-01"),
            models.Budget(user_id=user.id, category="bills", monthly_limit=4000.0, month="2026-01"),
        ]
        db.add_all(budgets)

        # 3. Add Realistic Indian Transactions
        transactions = [
            # Income
            models.Transaction(user_id=user.id, amount=45000.0, currency="INR", category="salary", description="Monthly Salary Credited", date=date(2026, 1, 1), transaction_type="income"),
            models.Transaction(user_id=user.id, amount=5000.0, currency="INR", category="salary", description="Freelance Project Bonus", date=date(2026, 1, 10), transaction_type="income"),

            # Expenses - Food
            models.Transaction(user_id=user.id, amount=350.0, currency="INR", category="food", description="Zomato Biryani Order", date=date(2026, 1, 3), transaction_type="expense"),
            models.Transaction(user_id=user.id, amount=80.0, currency="INR", category="food", description="Chai and Samosa with friends", date=date(2026, 1, 5), transaction_type="expense"),
            models.Transaction(user_id=user.id, amount=1200.0, currency="INR", category="food", description="Weekend Dinner at Haldiram", date=date(2026, 1, 12), transaction_type="expense"),
            models.Transaction(user_id=user.id, amount=420.0, currency="INR", category="food", description="Blinkit Snacks & Drinks", date=date(2026, 1, 15), transaction_type="expense"),

            # Expenses - Transport
            models.Transaction(user_id=user.id, amount=500.0, currency="INR", category="transport", description="Petrol in Activa", date=date(2026, 1, 4), transaction_type="expense"),
            models.Transaction(user_id=user.id, amount=280.0, currency="INR", category="transport", description="Uber Auto to Office", date=date(2026, 1, 8), transaction_type="expense"),
            models.Transaction(user_id=user.id, amount=600.0, currency="INR", category="transport", description="Metro Card Recharge", date=date(2026, 1, 14), transaction_type="expense"),

            # Expenses - Shopping & Bills
            models.Transaction(user_id=user.id, amount=1499.0, currency="INR", category="shopping", description="Myntra T-Shirt & Shoes", date=date(2026, 1, 9), transaction_type="expense"),
            models.Transaction(user_id=user.id, amount=799.0, currency="INR", category="bills", description="Airtel WiFi Bill", date=date(2026, 1, 6), transaction_type="expense"),
            models.Transaction(user_id=user.id, amount=299.0, currency="INR", category="bills", description="Mobile Prepaid Recharge", date=date(2026, 1, 11), transaction_type="expense"),
        ]
        db.add_all(transactions)

        db.commit()
        print("Successfully seeded demo transactions and budgets into database!")
    except Exception as e:
        db.rollback()
        print(f"Error seeding data: {e}")
    finally:
        db.close()

if __name__ == "__main__":
    seed()
    