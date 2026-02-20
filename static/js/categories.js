// js/categories.js

document.addEventListener('DOMContentLoaded', () => {
    console.log('DOM fully loaded and parsed - categories.js');
    checkAuthAndLoadData();
    const logoutButton = document.getElementById('logoutButton');
    if (logoutButton) {
        logoutButton.addEventListener('click', showAccountPopup);
    }
});

async function checkAuthAndLoadData() {
    try {
        const authResponse = await fetch('/todos');
        if (authResponse.status === 200) {
            console.log("User is authenticated");
            loadCategoriesAndTasks();
            loadCategoriesForForm();
            setupCategoryDeleteListener();
            setupAddTaskModalForCategoriesListener();
            setupAddCategoryFormListener();
        } else if (authResponse.status === 401) {
            console.log("User is not authenticated. Redirecting to login.");
            window.location.href = '/login';
        } else {
            console.error('Error checking authentication status:', authResponse.status);
        }
    } catch (error) {
        console.error('Error during initial auth check:', error);
    }
}

function setupCategoryDeleteListener() {
    const categoryList = document.getElementById('categoryList');
    if (categoryList) {
        categoryList.addEventListener('click', async (event) => {
            if (event.target.classList.contains('delete-category-btn')) {
                const categoryId = event.target.dataset.id;
                if (categoryId) {
                    const success = await deleteCategory(categoryId);
                    if (success) {
                        loadCategoriesAndTasks();
                        loadCategoriesForForm();
                    }
                }
            }
        });
    }
}

function setupAddTaskModalForCategoriesListener() {
    const categoryContainer = document.getElementById('categoryContainer');
    const addTaskModal = document.getElementById('addTaskModal');
    if (categoryContainer && addTaskModal) {
        categoryContainer.addEventListener('click', (event) => {
            if (event.target.classList.contains('add-task-to-category-btn')) {
                const categoryId = event.target.dataset.categoryId;
                const categoryIdInput = document.getElementById('categoryId');
                if (categoryIdInput) {
                    categoryIdInput.value = categoryId || '';
                }
                addTaskModal.style.display = 'block';
            }
        });
        const closeButton = addTaskModal.querySelector('.close-button');
        if (closeButton) {
            closeButton.addEventListener('click', () => {
                addTaskModal.style.display = 'none';
            });
        }
        window.addEventListener('click', (event) => {
            if (event.target === addTaskModal) {
                addTaskModal.style.display = 'none';
            }
        });
    } else {
        console.error("addTaskModal element not found. Ensure it has the ID 'addTaskModal'.");
    }
}

function setupAddCategoryFormListener() {
    const addCategoryForm = document.getElementById('addCategoryForm');
    if (addCategoryForm) {
        console.log('Add category form found:', addCategoryForm);
        addCategoryForm.addEventListener('submit', handleAddCategorySubmit);
        console.log('Add category form submit listener attached.');
    } else {
        console.error('Add category form not found. Ensure it has the ID "addCategoryForm".');
    }
}

async function loadCategoriesAndTasks() {
    try {
        const categories = await fetchCategories();
        const tasks = await fetchTasks();
        const categoryContainer = document.getElementById('categoryContainer');
        const categoryList = document.getElementById('categoryList');

        categoryList.innerHTML = '';
        categoryContainer.innerHTML = '';

        if (categories) {
            categories.forEach(category => {
                const listItem = document.createElement('li');
                listItem.textContent = category.name;
                const deleteButton = document.createElement('button');
                deleteButton.textContent = 'Delete';
                deleteButton.classList.add('delete-category-btn');
                deleteButton.dataset.id = category.id;
                listItem.appendChild(deleteButton);
                categoryList.appendChild(listItem);

                const categoryBox = document.createElement('div');
                categoryBox.classList.add('category-box');
                categoryBox.dataset.categoryId = category.id;
                categoryBox.innerHTML = `<h2>${category.name}</h2><ul class="task-list" id="category-${category.id}"></ul><button class="add-task-to-category-btn" data-category-id="${category.id}">Add New Task</button>`;
                categoryContainer.appendChild(categoryBox);

                const categoryTaskList = document.getElementById(`category-${category.id}`);
                if (categoryTaskList && tasks) {
                    tasks.forEach(task => {
                        if (task.categoryId === category.id) {
                            const taskCard = createTaskCard(task);
                            taskCard.draggable = true;
                            categoryTaskList.appendChild(taskCard);
                        }
                    });
                    if (typeof Sortable !== 'undefined') {
                        try {
                            Sortable.create(categoryTaskList, {
                                group: 'category',
                                draggable: 'li',
                                onEnd: async function (evt) {
                                    const taskId = evt.item.dataset.id;
                                    const newCategoryId = evt.to.closest('.category-box')?.dataset.categoryId || null;
                                    await updateTaskCategory(taskId, newCategoryId === 'null' ? null : parseInt(newCategoryId));
                                    loadCategoriesAndTasks();
                                }
                            });
                        } catch (error) {
                            console.error("Sortable error:", error);
                        }
                    } else {
                        console.error('Sortable library not loaded.');
                    }
                }
            });
            const noCategoryBox = document.createElement('div');
            noCategoryBox.classList.add('category-box');
            noCategoryBox.innerHTML = `<h2>No Category</h2><ul class="task-list" id="no-category-list"></ul>`;
            categoryContainer.appendChild(noCategoryBox);
            const noCategoryList = document.getElementById('no-category-list');
            if (noCategoryList && tasks) {
                tasks.forEach(task => {
                    if (!task.categoryId) {
                        const taskCard = createTaskCard(task);
                        taskCard.draggable = true;
                        noCategoryList.appendChild(taskCard);
                    }
                });
                if (typeof Sortable !== 'undefined') {
                    try {
                        Sortable.create(noCategoryList, {
                            group: 'category',
                            draggable: 'li',
                            onEnd: async function (evt) {
                                const taskId = evt.item.dataset.id;
                                const newCategoryId = evt.to.closest('.category-box')?.dataset.categoryId || null;
                                await updateTaskCategory(taskId, newCategoryId === 'null' ? null : parseInt(newCategoryId));
                                loadCategoriesAndTasks();
                            }
                        });
                    } catch (error) {
                         console.error("Sortable error:", error);
                    }
                } else {
                    console.error('Sortable library not loaded.');
                }
            }
        }
    } catch (error) {
        console.error('Error in loadCategoriesAndTasks:', error);
        alert('Failed to load categories and tasks. Please check the console for details.');
    }
}

async function fetchTasks() {
    try {
        const response = await fetch('/todos');
        if (!response.ok) {
            const message = await response.text();
            throw new Error(`HTTP error! status: ${response.status}, message: ${message}`);
        }
        return await response.json();
    } catch (error) {
        console.error('Error fetching tasks:', error);
        alert(`Failed to load tasks: ${error.message}`);
        return null;
    }
}

async function fetchCategories() {
    try {
        const response = await fetch('/categories');
        if (!response.ok) {
            const message = await response.text();
            throw new Error(`HTTP error! status: ${response.status}, message: ${message}`);
        }
        return await response.json();
    } catch (error) {
        console.error('Error fetching categories:', error);
        alert(`Failed to load categories: ${error.message}`);
        return null;
    }
}

async function updateTaskStatus(taskId, status) {
    try {
        const response = await fetch(`/todos/${taskId}`, {
            method: 'PATCH',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ status }),
        });
        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(`Failed to update task status: ${errorData.error || `HTTP error! status: ${response.status}`}`);
        }
        return await response.json();
    } catch (error) {
        console.error('Error updating task status:', error);
        alert(error.message);
        return null;
    }
}

async function updateTaskCategory(taskId, categoryId) {
    try {
        const response = await fetch(`/todos/${taskId}`, {
            method: 'PATCH',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ categoryId }),
        });
        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(`Failed to update task category: ${errorData.error || `HTTP error! status: ${response.status}`}`);
        }
        return await response.json();
    } catch (error) {
        console.error('Error updating task category:', error);
        alert(error.message);
        return null;
    }
}

async function deleteTask(taskId) {
    if (!confirm('Are you sure you want to delete this task?')) {
        return false;
    }
    try {
        const response = await fetch(`/todos/${taskId}`, {
            method: 'DELETE',
        });
        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(`Failed to delete task: ${errorData.error || `HTTP error! status: ${response.status}`}`);
        }
        alert('Task deleted successfully!');
        return true;
    } catch (error) {
        console.error('Error deleting task:', error);
        alert(error.message);
        return false;
    }
}

async function addCategory(name) {
    try {
        const response = await fetch('/categories', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ name }),
        });
        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(`Failed to add category: ${errorData.error || `HTTP error! status: ${response.status}`}`);
        }
        return await response.json();
    } catch (error) {
        console.error('Error adding category:', error);
        alert(error.message);
        return null;
    }
}

async function deleteCategory(categoryId) {
    if (!confirm('Are you sure you want to delete this category?')) {
        return false;
    }
    try {
        const response = await fetch(`/categories/${categoryId}`, {
            method: 'DELETE',
        });
        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(`Failed to delete category: ${errorData.error || `HTTP error! status: ${response.status}`}`);
        }
        alert('Category deleted successfully!');
        return true;
    } catch (error) {
        console.error('Error deleting category:', error);
        alert(error.message);
        return false;
    }
}

const addTaskForm = document.getElementById('addTaskForm');
if (addTaskForm) {
    console.log('addTaskForm found:', addTaskForm);
    addTaskForm.addEventListener('submit', handleAddTaskSubmit);
    console.log('addTaskForm submit listener attached.');
} else {
    console.error('addTaskForm not found. Ensure it has the ID "addTaskForm".');
}

async function handleAddTaskSubmit(event) {
    event.preventDefault();
    console.log('handleAddTaskSubmit called');
    const title = document.getElementById('title').value;
    const description = document.getElementById('description').value;
    const deadline = document.getElementById('deadline').value;
    const categoryId = document.getElementById('categoryId').value || null;
    const status = document.getElementById('status').value;
    const addTaskModal = document.getElementById('addTaskModal');
    const addTaskFormElement = document.getElementById('addTaskForm');

    const newTask = {
        title,
        description,
        deadline: deadline || null,
        categoryId,
        status,
    };

    try {
        const response = await fetch('/todos', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(newTask),
        });
        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(`Failed to add task: ${errorData.error || `HTTP error! status: ${response.status}`}`);
        }
        const data = await response.json();
        console.log('New task added:', data);
        alert('Task added successfully!');
        addTaskModal.style.display = 'none';
        if (addTaskFormElement) {
            addTaskFormElement.reset();
        }
        if (window.location.pathname.includes('index.html')) {
            loadAllTasks();
        } else if (window.location.pathname.includes('status.html')) {
            loadTasksByStatus();
        } else if (window.location.pathname.includes('categories.html')) {
            loadCategoriesAndTasks();
        }
    } catch (error) {
        console.error('Error adding task:', error);
        alert(error.message);
    }
}

async function loadCategoriesForForm() {
    const categoryDropdowns = document.querySelectorAll('#categoryId');
    const categories = await fetchCategories();
    if (categories && categoryDropdowns.length > 0) {
        categoryDropdowns.forEach(dropdown => {
            dropdown.innerHTML = '<option value="">No Category</option>';
            categories.forEach(category => {
                const option = document.createElement('option');
                option.value = category.id;
                option.textContent = category.name;
                dropdown.appendChild(option);
            });
        });
    }
}

function createTaskCard(task) {
    const listItem = document.createElement('li');
    listItem.dataset.id = task.id;
    listItem.innerHTML = `
        <h4>${task.title}</h4>
        ${task.description ? `<p class="description">${task.description}</p>` : ''}
        <p class="category">${task.category ? `Category: ${task.category.name}` : 'No Category'}</p>
        ${task.deadline ? `<p class="deadline">Deadline: ${new Date(task.deadline).toLocaleString()}</p>` : ''}
    `;
    return listItem;
}



async function handleAddCategorySubmit(event) {
    event.preventDefault();
    const newCategoryNameInput = document.getElementById('newCategoryName');
    const newCategoryName = newCategoryNameInput.value.trim();

    if (newCategoryName) {
        const newCategory = await addCategory(newCategoryName);
        if (newCategory) {
            console.log('New category added:', newCategory);
            newCategoryNameInput.value = ''; 
            loadCategoriesAndTasks();
            loadCategoriesForForm(); 
        }
    } else {
        alert('Please enter a category name.');
    }
}
