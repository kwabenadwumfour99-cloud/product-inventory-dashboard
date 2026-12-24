
"use strict";

// ==========================================
// 1. INITIAL INVENTORY AND STORAGE
// ==========================================

const STORAGE_KEY = "productFlowInventory";

const initialProducts = [
    { id: 1, name: "Laptop", category: "Electronics", price: 800 },
    { id: 2, name: "Mouse", category: "Electronics", price: 25 }
];

let inventory = loadInventory();

function loadInventory() {
    try {
        const savedData = localStorage.getItem(STORAGE_KEY);

        if (savedData === null) {
            return initialProducts.map(product => ({ ...product }));
        }

        const parsedData = JSON.parse(savedData);

        if (!Array.isArray(parsedData)) {
            return initialProducts.map(product => ({ ...product }));
        }

            return parsedData
            .filter(product =>
                product &&
                Number.isSafeInteger(product.id) &&
                product.id > 0 &&
                typeof product.name === "string" &&
                product.name.trim() !== "" &&
                product.name.length <= 80 &&
                (product.category === undefined ||
                    ["Electronics", "Food", "Clothing", "Building Materials", "Furniture", "Other"]
                        .includes(product.category)) &&
                typeof product.price === "number" &&
                Number.isFinite(product.price) &&
                product.price > 0 &&
                product.price <= 1000000000 &&
                (product.quantity === undefined ||
                    (Number.isSafeInteger(product.quantity) &&
                     product.quantity >= 0)) &&
                (product.minStock === undefined ||
                    (Number.isSafeInteger(product.minStock) &&
                     product.minStock >= 0))
            )
            .map(product => ({
                ...product,
                category: product.category ?? "Other",
                quantity: product.quantity ?? 0,
                minStock: product.minStock ?? 5
            }));
    
    } catch (error) {
        console.error("Could not load saved inventory:", error);
        return initialProducts.map(product => ({ ...product }));
    }
}

function saveInventory() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(inventory));
        return true;
    } catch (error) {
        console.error("Could not save inventory:", error);
        showMessage(
            "Changes could not be saved in browser storage.", true 
        );
        return false;
    }
}

// ==========================================
// 2. GET HTML ELEMENTS
// ==========================================

const productForm = document.getElementById("productForm");
const submitProductButton = document.getElementById("submitProductButton");
const cancelEditButton = document.getElementById("cancelEditButton");
const productTableBody = document.getElementById("productTableBody");
const emptyState = document.getElementById("emptyState");
const productCount = document.getElementById("productCount");

const totalProductsElement = document.getElementById("totalProducts");
const totalStockQuantityElement = document.getElementById("totalStockQuantity");
const lowStockProductsElement = document.getElementById("lowStockProducts");
const outOfStockProductsElement = document.getElementById("outOfStockProducts");
const totalValueElement = document.getElementById("totalValue");
const budgetProductsElement = document.getElementById("budgetProducts");
const affordableProductsElement = document.getElementById("affordableProducts");

const reportProductCount = document.getElementById("reportProductCount");
const reportTotalValue = document.getElementById("reportTotalValue");
const affordableNames = document.getElementById("affordableNames");
const exportButton = document.getElementById("exportButton");

// ==========================================

const productNameInput = document.getElementById("productName");
const productCategoryInput = document.getElementById("productCategory");
const productPriceInput = document.getElementById("productPrice");
let editingProductId = null;
const formMessage = document.getElementById("formMessage");

const searchInput = document.getElementById("searchInput");
const categoryFilter = document.getElementById("categoryFilter");
const sortOrder = document.getElementById("sortOrder");
// 3. HELPER FUNCTIONS
// ==========================================

const currencyFormatter = new Intl.NumberFormat("en-GH", {
    style: "currency",
    currency: "GHS",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
});

function formatCurrency(amount) {
    return currencyFormatter.format(amount);
}

function getCategory(price) {
    if (price < 50) {
        return "Budget";
    } else if (price < 500) {
        return "Standard";
    } else {
        return "Premium";
    }
}

function showMessage(message, isError = false) {
    formMessage.textContent = message;
    formMessage.classList.toggle("error", isError);
}

function createElement(tag, className, text) {
    const element = document.createElement(tag);

    if (className) {
        element.className = className;
    }

    if (text !== undefined) {
        element.textContent = text;
    }

    return element;
}

// ==========================================
// 4. ADD A PRODUCT
// ==========================================

productForm.addEventListener("submit", function (event) {
    event.preventDefault();

    const name = productNameInput.value.trim();
    const category = productCategoryInput.value;
    const price = Number(productPriceInput.value);

    if (name === "") {
        showMessage("Please enter a product name.", true);
        productNameInput.focus();
        return;
    }

    if (category === "") {
        showMessage("Please select a product category.", true);
        productCategoryInput.focus();
        return;
    }

    if (
        productPriceInput.value.trim() === "" ||
        !Number.isFinite(price) ||
        price <= 0 ||
        price > 1000000000
    ) {
        showMessage(
            "Enter a valid price greater than GH₵0 and no more than GH₵1,000,000,000.",
            true
        );
        productPriceInput.focus();
        return;
    }

        const quantity = Number(
        document.getElementById("productQuantity").value
    );

        const minStock = Number(
        document.getElementById("productMinStock").value
    );

    if (
    !Number.isSafeInteger(quantity) ||
    quantity < 0 ||
    !Number.isSafeInteger(minStock) ||
    minStock < 0
) {
    showMessage(
        "Quantity and minimum stock must be whole numbers of 0 or more.",
        true
    );
    return;
}

    if (inventory.length >= 10000) {
        showMessage("The inventory has reached its product limit.", true);
        return;
    }

    if (editingProductId !== null) {
    const productIndex = inventory.findIndex(
        product => product.id === editingProductId
    );

    if (productIndex === -1) {
        showMessage("Could not find the product to edit.", true);
        editingProductId = null;
        return;
    }

    const previousProduct = inventory[productIndex];

    inventory[productIndex] = {
        ...previousProduct,
        name: name,
        category: category,
        price: price,
        quantity: quantity,
        minStock: minStock
    };

    if (!saveInventory()) {
        inventory[productIndex] = previousProduct;
        return;
    }

    showMessage(`${name} was updated successfully!`);
    editingProductId = null;

    submitProductButton.innerHTML = '<span aria-hidden="true">＋</span> Add Product';

    cancelEditButton.hidden = true;

} else {
    if (inventory.length >= 10000) {
        showMessage("The inventory has reached its product limit.", true);
        return;
    }

    const newProduct = {
        id: Date.now(),
        name: name,
        category: category,
        price: price,
        quantity: quantity,
        minStock: minStock
    };

    // Avoid duplicate IDs if two products are added quickly.
    while (inventory.some(product => product.id === newProduct.id)) {
        newProduct.id++;
    }

    inventory.push(newProduct);

    if (!saveInventory()) {
        inventory.pop();
        return;
    }

    showMessage(`${name} was added successfully!`);
}

renderDashboard();

    showMessage(`${name} was added successfully!`);
    productForm.reset();
    productNameInput.focus();
});

// ==========================================
// 5. CALCULATE INVENTORY ANALYTICS
// ==========================================

function calculateTotal(items) {
    return items.reduce((total, item) => total + (item.price * (item.quantity ?? 0)), 0);
}

function updateAnalytics() {
    const totalValue = calculateTotal(inventory);

    const budgetProducts = inventory.filter(
        product => product.price < 50
    );

    const affordableProducts = inventory.filter(
        product => product.price < 200
    );

    const totalStockQuantity = inventory.reduce(
        (total, product) => total + (product.quantity ?? 0),
        0
    );

    const lowStockProducts = inventory.filter(
        product =>
            (product.quantity ?? 0) > 0 &&
            (product.quantity ?? 0) <= (product.minStock ?? 5)
    );

    const outOfStockProducts = inventory.filter(
        product => (product.quantity ?? 0) === 0
    );

    totalProductsElement.textContent = inventory.length;
    totalStockQuantityElement.textContent = totalStockQuantity;
    lowStockProductsElement.textContent = lowStockProducts.length;
    outOfStockProductsElement.textContent = outOfStockProducts.length;
    totalValueElement.textContent = formatCurrency(totalValue);
    budgetProductsElement.textContent = budgetProducts.length;
    affordableProductsElement.textContent = affordableProducts.length;

    reportProductCount.textContent = inventory.length;
    reportTotalValue.textContent = formatCurrency(totalValue);

    affordableNames.replaceChildren();

    if (affordableProducts.length === 0) {
        affordableNames.textContent = "No affordable products yet";
    } else {
        affordableProducts.forEach(product => {
            const tag = createElement("span", "name-tag", product.name);
            affordableNames.appendChild(tag);
        });
    }
}

// ==========================================
// 6. RENDER THE PRODUCT TABLE
// ==========================================

function renderProducts() {
    const searchTerm = searchInput.value.trim().toLowerCase();
    const selectedCategory = categoryFilter.value;
    const selectedSort = sortOrder.value;

    let visibleProducts = inventory.filter(product => {
        const matchesSearch = product.name
            .toLowerCase()
            .includes(searchTerm);

        const matchesCategory =
            selectedCategory === "all" ||
            (product.category ?? "Other") === selectedCategory;

        return matchesSearch && matchesCategory;
    });

    if (selectedSort === "low-high") {
        visibleProducts.sort((a, b) => a.price - b.price);
    } else if (selectedSort === "high-low") {
        visibleProducts.sort((a, b) => b.price - a.price);
    }

    productTableBody.replaceChildren();

    visibleProducts.forEach(product => {
        const row = document.createElement("tr");

        // Product name and initial
        const nameCell = document.createElement("td");
        const initial = createElement(
            "span",
            "product-initial",
            product.name.charAt(0).toUpperCase()
        );
        initial.setAttribute("aria-hidden", "true");

        const nameText = createElement(
            "span",
            "product-name",
            product.name
        );

        nameCell.append(initial, nameText);

        // Price
        const priceCell = createElement(
            "td",
            "price-cell",
            formatCurrency(product.price)
        );

        // Quantity in stock
        const quantityCell = createElement(
             "td",
             "quantity-cell",
             product.quantity ?? 0
        );

        const stockStatus =
            (product.quantity ?? 0) === 0
                ? "Out of Stock"
                : (product.quantity ?? 0) <= (product.minStock ?? 5)
                    ? "Low Stock"
                    : "In Stock";

        

        // Category badge
        const categoryCell = document.createElement("td");
        const statusClass = stockStatus === "Out of Stock"
            ? "status-out"
            : stockStatus === "Low Stock"
                ? "status-low"
                : "status-in";

        const statusCell = createElement(
            "td",
            `status-cell ${statusClass}`,
            stockStatus
        );

        const category = product.category ?? "Other";

        const badge = createElement(
            "span",
            `category-badge category-${category.toLowerCase()}`,
            category
        );

        categoryCell.appendChild(badge);

        // Delete button
        const actionCell = document.createElement("td");

        const editButton = createElement(
    "button",
    "edit-button",
    "Edit"
);

editButton.type = "button";
editButton.setAttribute(
    "aria-label",
    `Edit ${product.name}`
);

editButton.addEventListener("click", function () {
    editProduct(product.id);
});

        const deleteButton = createElement(
            "button",
            "delete-button",
            "Delete"
        );

        deleteButton.type = "button";
        deleteButton.setAttribute(
            "aria-label",
            `Delete ${product.name}`
        );

        deleteButton.addEventListener("click", function () {
            deleteProduct(product.id);
        });

        actionCell.appendChild(editButton);
        actionCell.appendChild(deleteButton);

        row.append(nameCell, priceCell, quantityCell, statusCell, categoryCell, actionCell);
        productTableBody.appendChild(row);
    });

    emptyState.hidden = visibleProducts.length > 0;

    productCount.textContent =
        `${visibleProducts.length} of ${inventory.length} products`;
}

// ==========================================
// 7. DELETE A PRODUCT
// ==========================================

function deleteProduct(id) {
    const product = inventory.find(item => item.id === id);

    if (!product) {
        return;
    }

    const confirmed = window.confirm(
        `Are you sure you want to delete "${product.name}"?`
    );

    if (!confirmed) {
        return;
    }

    inventory = inventory.filter(item => item.id !== id);

    if (!saveInventory()) {
    inventory.push(product);
    return;
}

renderDashboard();
showMessage(`${product.name} was deleted.`);
}

function editProduct(id) {
    const product = inventory.find(item => item.id === id);

    if (!product) {
        showMessage("Product not found.", true);
        return;
    }

    editingProductId = id;
    submitProductButton.innerHTML = '<span aria-hidden="true">✓</span> Update Product';
    cancelEditButton.hidden = false;

    productNameInput.value = product.name;
    productCategoryInput.value = product.category ?? "Other";
    productPriceInput.value = product.price;

    document.getElementById("productQuantity").value =
        product.quantity ?? 0;

    document.getElementById("productMinStock").value =
        product.minStock ?? 5;

    showMessage(`Editing ${product.name}. Make your changes and submit the form.`);

    productNameInput.focus();
}

function cancelEdit() {
    editingProductId = null;

    productForm.reset();

    submitProductButton.innerHTML =
        '<span aria-hidden="true">＋</span> Add Product';

    cancelEditButton.hidden = true;

    showMessage("Editing cancelled.");

    productNameInput.focus();
}

cancelEditButton.addEventListener("click", cancelEdit);

// ==========================================
// 8. RENDER THE ENTIRE DASHBOARD
// ==========================================

function renderDashboard() {
    updateAnalytics();
    renderProducts();
}

// ==========================================
// 9. SEARCH, FILTER, AND SORT EVENTS
// ==========================================

searchInput.addEventListener("input", renderProducts);

categoryFilter.addEventListener("change", renderProducts);

sortOrder.addEventListener("change", renderProducts);

// ==========================================
// 10. EXPORT INVENTORY AS A CSV FILE
// ==========================================

function escapeCSV(value) {
    const text = String(value);
    return `"${text.replace(/"/g, '""')}"`;
}

exportButton.addEventListener("click", function () {
    const headers = ["Product Name", "Price (GHS)", "Quantity", "Minimum Stock", "Stock Status", "Category"];

    const rows = inventory.map(product => {
        const quantity = product.quantity ?? 0;
        const minStock = product.minStock ?? 5;
        
        const stockStatus =
            quantity === 0
                 ? "Out of Stock"
                : quantity <= minStock
                      ? "Low Stock"
                      : "In Stock";
       
        return [              
        product.name,
        product.price.toFixed(2),
        quantity,
        minStock,
        stockStatus,
        getCategory(product.price)
    ];
});

    const csvContent = [headers, ...rows]
        .map(row => row.map(escapeCSV).join(","))
        .join("\r\n");

    // UTF-8 BOM helps spreadsheet programs display text correctly.
    const blob = new Blob(["\uFEFF", csvContent], {
        type: "text/csv;charset=utf-8;"
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "product-inventory-report.csv";

    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);
});

// ==========================================
// 11. START THE APPLICATION
// ==========================================

renderDashboard();

console.log("Product Inventory Dashboard is ready!");
console.log("Initial inventory:", inventory);
