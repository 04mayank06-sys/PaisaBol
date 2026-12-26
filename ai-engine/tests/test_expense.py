from services.expense_extraction import extract_expense

# Test input
text = """
Maine aaj 250 rupaye groceries pe
aur 150 rupaye petrol pe kharch kiye.
"""

try:

    result = extract_expense(text)

    print("\n========== EXPENSE EXTRACTION RESULT ==========")

    for transaction in result["transactions"]:

        print("\nTransaction:")

        print("Amount:", transaction["amount"])
        print("Currency:", transaction["currency"])
        print("Category:", transaction["category"])
        print("Description:", transaction["description"])
        print("Type:", transaction["transaction_type"])

    print("\nNeeds clarification:", result["needs_clarification"])

    print("===============================================")

except Exception as e:

    print("Test failed:", e)