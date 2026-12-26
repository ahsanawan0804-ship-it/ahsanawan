#!/usr/bin/env bash
# ---------------------------------------------------------------------------
# ROYAL FOOD HUB - automated test for the C++ console program
# 1. Compiles Royal_Food_Hub.cpp with a standard C++ compiler.
# 2. Runs scripted console sessions and checks the output.
# ---------------------------------------------------------------------------
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

BIN="$TMP/royal_food_hub"
g++ -std=c++17 -Wall -Wextra -o "$BIN" "$ROOT/Royal_Food_Hub.cpp"
echo "OK: Royal_Food_Hub.cpp compiled with g++"

fail() { echo "FAIL: $1"; exit 1; }

# ------------------- Scenario 1: full ordering workflow -------------------
cat > "$TMP/in1.txt" <<'EOF'
1
2
Ali Khan
03001234567
1
1
2
15
2
0
0
2
admin123
1
2
1001
1
3
1001
Bilal
3
1
4
1001
6
0
4
EOF

OUT1="$("$BIN" < "$TMP/in1.txt")"
echo "$OUT1" > "$TMP/out1.txt"

# Chicken Biryani 450 x 2 = 900, Cold Drink 120 x 2 = 240
# Subtotal 1140.00, GST 16% = 182.40, Delivery 150.00, Grand Total 1472.40
echo "$OUT1" | grep -q "INV-1001" || fail "invoice number INV-1001 missing"
echo "$OUT1" | grep -q "Ali Khan" || fail "customer name missing"
echo "$OUT1" | grep -q "1140.00" || fail "subtotal 1140.00 missing"
echo "$OUT1" | grep -q "182.40" || fail "GST 182.40 missing"
echo "$OUT1" | grep -q "1472.40" || fail "grand total 1472.40 missing"
echo "$OUT1" | grep -q "Out for Delivery" || fail "delivery status update missing"
echo "$OUT1" | grep -q "Bilal" || fail "delivery person name missing"
echo "$OUT1" | grep -q "Total Sales       : PKR 1472.40" || fail "sales summary total missing"
echo "OK: scenario 1 - order, bill, admin status, delivery tracking and report"

# ------------------- Scenario 2: pickup order (no delivery fee) ------------
cat > "$TMP/in2.txt" <<'EOF'
1
2
Sara Ahmed
03211234567
2
4
1
0
0
3
4
EOF

OUT2="$("$BIN" < "$TMP/in2.txt")"
# Pizza 1200 x 1 = 1200, GST 16% = 192.00, delivery 0.00, total 1392.00
echo "$OUT2" | grep -q "1392.00" || fail "pickup grand total 1392.00 missing"
echo "$OUT2" | grep -q "Order Type     : Pickup" || fail "pickup order type missing"
echo "$OUT2" | grep -Eq "Delivery Charges +PKR +0\.00" || fail "pickup delivery charge should be 0.00"
echo "$OUT2" | grep -q "Chicken Biryani" || fail "menu display missing"
echo "OK: scenario 2 - pickup billing and menu display"

# --------------- Scenario 3: wrong admin password, remove order ------------
cat > "$TMP/in3.txt" <<'EOF'
1
2
Bilal Tariq
03009998888
1
1
1
0
0
2
wrongpass
2
admin123
5
1001
1
1
6
0
4
EOF

OUT3="$("$BIN" < "$TMP/in3.txt")"
echo "$OUT3" | grep -q "Access denied" || fail "wrong admin password was not rejected"
echo "$OUT3" | grep -q "Order 1001 removed" || fail "order removal missing"
echo "$OUT3" | grep -q "No orders found" || fail "orders list not empty after removal"
echo "$OUT3" | grep -q "Total Orders      : 0" || fail "sales summary after removal wrong"
echo "OK: scenario 3 - admin access check and order removal"

echo "ALL C++ TESTS PASSED"
