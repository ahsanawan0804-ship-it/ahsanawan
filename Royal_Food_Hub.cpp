// ============================================================================
// ROYAL FOOD HUB - Restaurant Management Console Program
// First Semester Computer Science Project
//
// This console program uses ONLY beginner C++ concepts:
//   variables, data types, input/output, if-else, switch, for loops,
//   while loops, do-while loops, functions and arrays.
// No classes, inheritance, templates, pointers or STL containers are used.
//
// It is a SEPARATE console application. It does not run inside the website.
// The website (React + Node.js) is the online version of the same restaurant
// management idea, and both follow the same billing rules:
//   Subtotal + 16% GST + Delivery Charges (150 PKR for delivery, 0 for pickup).
//
// Compile:  g++ -std=c++17 -o royal_food_hub Royal_Food_Hub.cpp
// Run:      ./royal_food_hub
//
// Default admin password: admin123
// ============================================================================

#include <iostream>
#include <string>
#include <iomanip>
using namespace std;

// ------------------------- constants and storage -------------------------
const int MAX_FOODS = 30;    // maximum food items in the menu
const int MAX_ORDERS = 50;   // maximum orders kept in memory
const int MAX_ITEMS = 10;    // maximum different items in one order

const double GST_RATE = 0.16;          // 16% GST (same rate as the website)
const double DELIVERY_CHARGES = 150.0; // flat delivery charges in PKR

// Food menu arrays (the menu)
string foodName[MAX_FOODS];
string foodCategory[MAX_FOODS];
double foodPrice[MAX_FOODS];
bool foodAvailable[MAX_FOODS];
int foodCount = 0;

// Order arrays (the orders placed by customers)
int orderNumber[MAX_ORDERS];
string orderCustomer[MAX_ORDERS];
string orderPhone[MAX_ORDERS];
char orderType[MAX_ORDERS];            // 'D' = Delivery, 'P' = Pickup
int orderStatus[MAX_ORDERS];           // 0..6 (see ORDER_STATUS_NAMES)
int orderItems[MAX_ORDERS][MAX_ITEMS]; // food index for each item
int orderQty[MAX_ORDERS][MAX_ITEMS];   // quantity for each item
int orderItemCount[MAX_ORDERS];        // how many different items
string orderRider[MAX_ORDERS];         // assigned delivery person
int deliveryStatusNo[MAX_ORDERS];      // 0..4 (see DELIVERY_STATUS_NAMES)
int orderCount = 0;
int nextOrderNumber = 1001;

// Bill result: filled by calculateBill() and used by printBill()
double billSubtotal = 0;
double billGst = 0;
double billDelivery = 0;
double billTotal = 0;

// Status names (arrays of text)
string ORDER_STATUS_NAMES[7] = {
    "Pending", "Confirmed", "Preparing", "Ready",
    "Out for Delivery", "Delivered", "Cancelled"
};

string DELIVERY_STATUS_NAMES[5] = {
    "Waiting", "Assigned", "Picked Up", "Out for Delivery", "Delivered"
};

// --------------------------- function prototypes --------------------------
void showMenu();
void addOrder();
void removeOrder();
void calculateBill(int orderIndex);
void printBill(int orderIndex);
void customerPanel();
void adminPanel();
void deliveryStatus();
void displayOrders();
void loadSampleMenu();
void addFood(string name, string category, double price, bool available);
int findOrderIndex(int number);
void updateOrderStatus();
void updateDelivery();
void salesSummary();

// ------------------------------ helper functions ---------------------------
void addFood(string name, string category, double price, bool available) {
    foodName[foodCount] = name;
    foodCategory[foodCount] = category;
    foodPrice[foodCount] = price;
    foodAvailable[foodCount] = available;
    foodCount = foodCount + 1;
}

// Fill the menu with editable sample items and sample prices in PKR.
void loadSampleMenu() {
    addFood("Chicken Biryani", "Biryani", 450.00, true);
    addFood("Beef Biryani", "Biryani", 520.00, true);
    addFood("Chicken Pulao", "Rice", 400.00, true);
    addFood("Pizza", "Pizza", 1200.00, true);
    addFood("Chicken Burger", "Burger", 550.00, true);
    addFood("Beef Burger", "Burger", 650.00, true);
    addFood("Zinger Burger", "Burger", 600.00, true);
    addFood("BBQ Platter", "BBQ", 1450.00, true);
    addFood("Chicken Tikka", "BBQ", 700.00, true);
    addFood("Malai Boti", "BBQ", 750.00, true);
    addFood("Chinese Rice", "Chinese", 500.00, true);
    addFood("Chow Mein", "Chinese", 480.00, false); // sample unavailable item
    addFood("Fries", "Fast Food", 250.00, true);
    addFood("Club Sandwich", "Sandwich", 420.00, true);
    addFood("Cold Drink", "Drinks", 120.00, true);
    addFood("Fresh Juice", "Drinks", 250.00, true);
    addFood("Kheer", "Dessert", 300.00, true);
    addFood("Family Deal", "Deal", 3200.00, true);
}

// Find an order by its order number. Returns the array index or -1.
int findOrderIndex(int number) {
    for (int i = 0; i < orderCount; i++) {
        if (orderNumber[i] == number) {
            return i;
        }
    }
    return -1;
}

// ------------------------- required function: showMenu ---------------------
void showMenu() {
    cout << endl;
    cout << "================= ROYAL FOOD HUB - FOOD MENU =================" << endl;
    cout << left << setw(4) << "No" << setw(24) << "Food Name" << setw(14) << "Category"
         << right << setw(12) << "Price (PKR)" << "   Availability" << endl;
    for (int i = 0; i < foodCount; i++) {
        string availability = "Available";
        if (foodAvailable[i] == false) {
            availability = "Unavailable";
        }
        cout << left << setw(4) << (i + 1) << setw(24) << foodName[i] << setw(14) << foodCategory[i]
             << right << setw(12) << fixed << setprecision(2) << foodPrice[i]
             << "   " << availability << endl;
    }
    cout << "Prices are editable sample prices in Pakistani Rupees." << endl;
    cout << "===============================================================" << endl;
}

// ---------------------- required function: calculateBill -------------------
// Uses the simple billing formula:
//   subtotal = sum of (price x quantity)
//   gst      = subtotal x 16%
//   delivery = 150 for delivery orders, 0 for pickup orders
//   total    = subtotal + gst + delivery
void calculateBill(int orderIndex) {
    double subtotal = 0;
    for (int i = 0; i < orderItemCount[orderIndex]; i++) {
        int item = orderItems[orderIndex][i];
        int quantity = orderQty[orderIndex][i];
        subtotal = subtotal + foodPrice[item] * quantity;
    }
    billSubtotal = subtotal;
    billGst = subtotal * GST_RATE;
    if (orderType[orderIndex] == 'D') {
        billDelivery = DELIVERY_CHARGES;
    } else {
        billDelivery = 0;
    }
    billTotal = billSubtotal + billGst + billDelivery;
}

// ------------------------ required function: printBill ---------------------
void printBill(int orderIndex) {
    calculateBill(orderIndex);

    string typeText = "Pickup";
    if (orderType[orderIndex] == 'D') {
        typeText = "Delivery";
    }

    cout << endl;
    cout << "===============================================" << endl;
    cout << "                 ROYAL FOOD HUB                " << endl;
    cout << "           Restaurant Management System        " << endl;
    cout << "===============================================" << endl;
    cout << "Invoice Number : INV-" << orderNumber[orderIndex] << endl;
    cout << "Customer Name  : " << orderCustomer[orderIndex] << endl;
    cout << "Phone Number   : " << orderPhone[orderIndex] << endl;
    cout << "Order Type     : " << typeText << endl;
    cout << "Order Status   : " << ORDER_STATUS_NAMES[orderStatus[orderIndex]] << endl;
    cout << "-----------------------------------------------" << endl;
    cout << left << setw(24) << "Food Item" << right << setw(6) << "Qty"
         << setw(12) << "Price" << setw(14) << "Total" << endl;
    for (int i = 0; i < orderItemCount[orderIndex]; i++) {
        int item = orderItems[orderIndex][i];
        int quantity = orderQty[orderIndex][i];
        cout << left << setw(24) << foodName[item] << right << setw(6) << quantity
             << setw(12) << fixed << setprecision(2) << foodPrice[item]
             << setw(14) << foodPrice[item] * quantity << endl;
    }
    cout << "-----------------------------------------------" << endl;
    cout << left << setw(20) << "Subtotal" << right << setw(8) << "PKR" << setw(12) << billSubtotal << endl;
    cout << left << setw(20) << "GST (16%)" << right << setw(8) << "PKR" << setw(12) << billGst << endl;
    cout << left << setw(20) << "Delivery Charges" << right << setw(8) << "PKR" << setw(12) << billDelivery << endl;
    cout << left << setw(20) << "Grand Total" << right << setw(8) << "PKR" << setw(12) << billTotal << endl;
    cout << "===============================================" << endl;
}

// ------------------------ required function: addOrder ----------------------
void addOrder() {
    if (orderCount >= MAX_ORDERS) {
        cout << "Order storage is full. Please remove old orders first." << endl;
        return;
    }

    int index = orderCount; // the new order will be stored at this index

    cin.ignore(1000, '\n'); // clear the leftover Enter key before reading a full line
    cout << "Enter customer full name: ";
    getline(cin, orderCustomer[index]);

    cout << "Enter customer phone number: ";
    cin >> orderPhone[index];

    int typeChoice = 0;
    while (typeChoice != 1 && typeChoice != 2) {
        cout << "Order type: enter 1 for Delivery or 2 for Pickup: ";
        cin >> typeChoice;
    }
    if (typeChoice == 1) {
        orderType[index] = 'D';
    } else {
        orderType[index] = 'P';
    }

    orderItemCount[index] = 0;
    orderRider[index] = "";
    deliveryStatusNo[index] = 0;

    cout << endl << "Add items one by one. Enter 0 to finish the order." << endl;
    int menuChoice = -1;
    while (menuChoice != 0) {
        cout << "Enter menu item number (0 to finish): ";
        cin >> menuChoice;

        if (menuChoice == 0) {
            // finish the loop
        } else if (menuChoice < 1 || menuChoice > foodCount) {
            cout << "Invalid menu item number." << endl;
        } else if (foodAvailable[menuChoice - 1] == false) {
            cout << "Sorry, " << foodName[menuChoice - 1] << " is currently unavailable." << endl;
        } else {
            int quantity = 0;
            cout << "Enter quantity: ";
            cin >> quantity;
            if (quantity <= 0) {
                cout << "Quantity must be 1 or more." << endl;
            } else {
                int item = menuChoice - 1;
                // If the same food is already in the order, just add more quantity
                int foundAt = -1;
                for (int i = 0; i < orderItemCount[index]; i++) {
                    if (orderItems[index][i] == item) {
                        foundAt = i;
                    }
                }
                if (foundAt != -1) {
                    orderQty[index][foundAt] = orderQty[index][foundAt] + quantity;
                    cout << "Added " + to_string(quantity) << " more " << foodName[item] << "." << endl;
                } else if (orderItemCount[index] >= MAX_ITEMS) {
                    cout << "This order already has " << MAX_ITEMS << " different items." << endl;
                } else {
                    orderItems[index][orderItemCount[index]] = item;
                    orderQty[index][orderItemCount[index]] = quantity;
                    orderItemCount[index] = orderItemCount[index] + 1;
                    cout << foodName[item] << " added to the order." << endl;
                }
            }
        }
    }

    if (orderItemCount[index] == 0) {
        cout << "No items were added, so the order was cancelled." << endl;
        return;
    }

    orderNumber[index] = nextOrderNumber;
    nextOrderNumber = nextOrderNumber + 1;
    orderStatus[index] = 0; // Pending
    orderCount = orderCount + 1;

    cout << endl << "Order placed successfully! Your order number is " << orderNumber[index] << "." << endl;
    printBill(index);
}

// ----------------------- required function: removeOrder --------------------
void removeOrder() {
    if (orderCount == 0) {
        cout << "No orders found." << endl;
        return;
    }

    int number = 0;
    cout << "Enter order number to remove: ";
    cin >> number;

    int index = findOrderIndex(number);
    if (index == -1) {
        cout << "Order not found." << endl;
        return;
    }

    cout << "Remove order " << number << " placed by " << orderCustomer[index] << "? Enter 1 for Yes, 0 for No: ";
    int confirm = 0;
    cin >> confirm;
    if (confirm != 1) {
        cout << "Remove cancelled." << endl;
        return;
    }

    // Shift all later orders one place back so the removed order disappears
    for (int i = index; i < orderCount - 1; i++) {
        orderNumber[i] = orderNumber[i + 1];
        orderCustomer[i] = orderCustomer[i + 1];
        orderPhone[i] = orderPhone[i + 1];
        orderType[i] = orderType[i + 1];
        orderStatus[i] = orderStatus[i + 1];
        orderItemCount[i] = orderItemCount[i + 1];
        orderRider[i] = orderRider[i + 1];
        deliveryStatusNo[i] = deliveryStatusNo[i + 1];
        for (int j = 0; j < MAX_ITEMS; j++) {
            orderItems[i][j] = orderItems[i + 1][j];
            orderQty[i][j] = orderQty[i + 1][j];
        }
    }
    orderCount = orderCount - 1;
    cout << "Order " << number << " removed." << endl;
}

// ---------------------- required function: displayOrders -------------------
void displayOrders() {
    if (orderCount == 0) {
        cout << "No orders found." << endl;
        return;
    }

    cout << endl << "--------------------------- ALL ORDERS ---------------------------" << endl;
    for (int i = 0; i < orderCount; i++) {
        calculateBill(i);
        string typeText = "Pickup";
        if (orderType[i] == 'D') {
            typeText = "Delivery";
        }
        cout << "Order No: " << orderNumber[i]
             << " | Customer: " << orderCustomer[i]
             << " | Phone: " << orderPhone[i]
             << " | Type: " << typeText
             << " | Total: PKR " << fixed << setprecision(2) << billTotal
             << " | Status: " << ORDER_STATUS_NAMES[orderStatus[i]] << endl;
    }
    cout << "-------------------------------------------------------------------" << endl;
}

// --------------------- required function: deliveryStatus -------------------
// Shows the (simulated) tracking information for one order.
// There is no real GPS - the admin panel updates this status manually.
void deliveryStatus() {
    if (orderCount == 0) {
        cout << "No orders found." << endl;
        return;
    }

    int number = 0;
    cout << "Enter order number to track: ";
    cin >> number;

    int index = findOrderIndex(number);
    if (index == -1) {
        cout << "Order not found." << endl;
        return;
    }

    cout << endl << "---------- DELIVERY STATUS (SIMULATED TRACKING) ----------" << endl;
    cout << "Order Number   : " << orderNumber[index] << endl;
    cout << "Customer Name  : " << orderCustomer[index] << endl;
    cout << "Customer Phone : " << orderPhone[index] << endl;
    cout << "Order Status   : " << ORDER_STATUS_NAMES[orderStatus[index]] << endl;
    if (orderType[index] == 'P') {
        cout << "Order Type     : Pickup" << endl;
        cout << "This is a pickup order, so there is no delivery for it." << endl;
    } else {
        cout << "Order Type     : Delivery" << endl;
        cout << "Delivery Status: " << DELIVERY_STATUS_NAMES[deliveryStatusNo[index]] << endl;
        if (orderRider[index] == "") {
            cout << "Delivery Person: Not assigned yet" << endl;
        } else {
            cout << "Delivery Person: " << orderRider[index] << endl;
        }
        cout << "Note: this is simulated tracking updated by the admin." << endl;
    }
    cout << "----------------------------------------------------------" << endl;
}

// ---------------------- required function: customerPanel --------------------
void customerPanel() {
    int choice = -1;
    do {
        cout << endl << "========= ROYAL FOOD HUB - CUSTOMER PANEL =========" << endl;
        cout << "1. Show Food Menu" << endl;
        cout << "2. Add Order (Place New Order)" << endl;
        cout << "3. Display Orders" << endl;
        cout << "4. Order Tracking / Delivery Status" << endl;
        cout << "5. Print Receipt (Bill)" << endl;
        cout << "0. Back to Main Menu" << endl;
        cout << "Enter choice: ";
        cin >> choice;

        switch (choice) {
            case 1:
                showMenu();
                break;
            case 2:
                addOrder();
                break;
            case 3:
                displayOrders();
                break;
            case 4:
                deliveryStatus();
                break;
            case 5: {
                int number = 0;
                cout << "Enter order number for the receipt: ";
                cin >> number;
                int index = findOrderIndex(number);
                if (index == -1) {
                    cout << "Order not found." << endl;
                } else {
                    printBill(index);
                }
                break;
            }
            case 0:
                cout << "Returning to main menu..." << endl;
                break;
            default:
                cout << "Invalid choice. Please enter 0 to 5." << endl;
        }
    } while (choice != 0);
}

// ------------------------ admin helpers (use switch) -----------------------
void updateOrderStatus() {
    if (orderCount == 0) {
        cout << "No orders found." << endl;
        return;
    }

    int number = 0;
    cout << "Enter order number to update: ";
    cin >> number;

    int index = findOrderIndex(number);
    if (index == -1) {
        cout << "Order not found." << endl;
        return;
    }

    cout << "Current status: " << ORDER_STATUS_NAMES[orderStatus[index]] << endl;
    cout << "0. Pending" << endl;
    cout << "1. Confirmed" << endl;
    cout << "2. Preparing" << endl;
    cout << "3. Ready" << endl;
    cout << "4. Out for Delivery" << endl;
    cout << "5. Delivered" << endl;
    cout << "6. Cancelled" << endl;
    cout << "Enter new status number (0-6): ";
    int newStatus = 0;
    cin >> newStatus;

    if (newStatus < 0 || newStatus > 6) {
        cout << "Invalid status number." << endl;
        return;
    }

    orderStatus[index] = newStatus;

    // Keep the simulated delivery record in step with the order status
    if (orderType[index] == 'D') {
        if (newStatus == 4 && deliveryStatusNo[index] < 3) {
            deliveryStatusNo[index] = 3; // Out for Delivery
        }
        if (newStatus == 5) {
            deliveryStatusNo[index] = 4; // Delivered
        }
    }

    cout << "Order " << number << " status updated to " << ORDER_STATUS_NAMES[newStatus] << "." << endl;
}

void updateDelivery() {
    if (orderCount == 0) {
        cout << "No orders found." << endl;
        return;
    }

    int number = 0;
    cout << "Enter delivery order number: ";
    cin >> number;

    int index = findOrderIndex(number);
    if (index == -1) {
        cout << "Order not found." << endl;
        return;
    }
    if (orderType[index] == 'P') {
        cout << "This is a pickup order, so it has no delivery." << endl;
        return;
    }

    cin.ignore(1000, '\n');
    cout << "Enter delivery person name: ";
    getline(cin, orderRider[index]);

    cout << "0. Waiting" << endl;
    cout << "1. Assigned" << endl;
    cout << "2. Picked Up" << endl;
    cout << "3. Out for Delivery" << endl;
    cout << "4. Delivered" << endl;
    cout << "Enter delivery status number (0-4): ";
    int newStatus = 0;
    cin >> newStatus;

    if (newStatus < 0 || newStatus > 4) {
        cout << "Invalid delivery status number." << endl;
        return;
    }

    deliveryStatusNo[index] = newStatus;

    // Keep the order status in step with the delivery status
    if (newStatus == 1 && orderStatus[index] == 0) {
        orderStatus[index] = 1; // Confirmed
    }
    if (newStatus == 3) {
        orderStatus[index] = 4; // Out for Delivery
    }
    if (newStatus == 4) {
        orderStatus[index] = 5; // Delivered
    }

    cout << "Delivery for order " << number << " updated to "
         << DELIVERY_STATUS_NAMES[newStatus] << " (Delivery person: "
         << orderRider[index] << ")." << endl;
}

void salesSummary() {
    int delivered = 0;
    int cancelled = 0;
    int active = 0;
    double totalSales = 0;
    double deliveredSales = 0;

    for (int i = 0; i < orderCount; i++) {
        calculateBill(i);
        if (orderStatus[i] == 6) {
            cancelled = cancelled + 1;
        } else {
            totalSales = totalSales + billTotal;
            if (orderStatus[i] == 5) {
                delivered = delivered + 1;
                deliveredSales = deliveredSales + billTotal;
            } else {
                active = active + 1;
            }
        }
    }

    double average = 0;
    int counted = orderCount - cancelled;
    if (counted > 0) {
        average = totalSales / counted;
    }

    cout << endl << "=============== SALES SUMMARY REPORT ===============" << endl;
    cout << fixed << setprecision(2);
    cout << "Total Orders      : " << orderCount << endl;
    cout << "Active Orders     : " << active << endl;
    cout << "Delivered Orders  : " << delivered << endl;
    cout << "Cancelled Orders  : " << cancelled << endl;
    cout << "Total Sales       : PKR " << totalSales << endl;
    cout << "Delivered Sales   : PKR " << deliveredSales << endl;
    cout << "Average Order     : PKR " << average << endl;
    cout << "===================================================" << endl;
}

// ------------------------- required function: adminPanel -------------------
void adminPanel() {
    string password;
    cout << endl << "Enter admin password: ";
    cin >> password;

    if (password != "admin123") {
        cout << "Access denied. Only the admin can open this panel." << endl;
        return;
    }
    cout << "Admin login successful." << endl;

    int choice = -1;
    do {
        cout << endl << "========= ROYAL FOOD HUB - ADMIN PANEL =========" << endl;
        cout << "1. Display All Orders" << endl;
        cout << "2. Update Order Status" << endl;
        cout << "3. Update Delivery (assign delivery person and status)" << endl;
        cout << "4. View Delivery Status" << endl;
        cout << "5. Remove Order" << endl;
        cout << "6. Sales Summary Report" << endl;
        cout << "0. Back to Main Menu" << endl;
        cout << "Enter choice: ";
        cin >> choice;

        switch (choice) {
            case 1:
                displayOrders();
                break;
            case 2:
                updateOrderStatus();
                break;
            case 3:
                updateDelivery();
                break;
            case 4:
                deliveryStatus();
                break;
            case 5:
                removeOrder();
                break;
            case 6:
                salesSummary();
                break;
            case 0:
                cout << "Logging out of admin panel..." << endl;
                break;
            default:
                cout << "Invalid choice. Please enter 0 to 6." << endl;
        }
    } while (choice != 0);
}

// -------------------------------- main -------------------------------------
int main() {
    loadSampleMenu();

    cout << "==================================================" << endl;
    cout << "              WELCOME TO ROYAL FOOD HUB           " << endl;
    cout << "       Restaurant Management Console Program      " << endl;
    cout << "==================================================" << endl;

    int choice = -1;
    do {
        cout << endl << "================ MAIN MENU ================" << endl;
        cout << "1. Customer Panel" << endl;
        cout << "2. Admin Panel" << endl;
        cout << "3. Show Food Menu" << endl;
        cout << "4. Exit Program" << endl;
        cout << "Enter choice: ";
        cin >> choice;

        switch (choice) {
            case 1:
                customerPanel();
                break;
            case 2:
                adminPanel();
                break;
            case 3:
                showMenu();
                break;
            case 4:
                cout << "Thank you for using Royal Food Hub. Goodbye!" << endl;
                break;
            default:
                cout << "Invalid choice. Please enter 1 to 4." << endl;
        }
    } while (choice != 4);

    return 0;
}
