from status import can_change

# ทดสอบสถานะไปทีละขั้นได้
def test_continue():
    result = can_change("PENDING", "PACKED")
    assert result == True
    result = can_change("SHIPPED", "DELIVERED")
    assert result == True
    result = can_change("PACKED", "SHIPPED")
    assert result == True

# ทดสอบห้ามข้ามขั้นสถานะ
def test_skip():
    result = can_change("PENDING", "SHIPPED")
    assert result == False

# ทดสอบห้ามย้อนสถานะ
def test_reverse():
    result = can_change("DELIVERED", "SHIPPED")
    assert result == False

# ทดสอบยกเลิกได้แค่สถานะ pending หรือ packed
def test_cancel():
    result = can_change("PENDING", "CANCELLED")
    assert result == True
    result = can_change("PACKED", "CANCELLED")
    assert result == True
    result = can_change("SHIPPED", "CANCELLED")
    assert result == False

# ทดสอบสถานะเหมือนกัน
def test_same():
    result = can_change("PENDING", "PENDING")
    assert result == False
    result = can_change("DELIVERED", "DELIVERED")
    assert result == False

# ทดสอบสถานะสุดท้ายแล้วไม่สามารถเปลี่ยนได้
def test_final():
    result = can_change("DELIVERED", "CANCELLED")
    assert result == False
    result = can_change("CANCELLED", "DELIVERED")
    assert result == False
