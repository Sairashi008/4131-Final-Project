document.addEventListener('DOMContentLoaded', () => {
    checkAuthAndInitApp();

    const logoutButton = document.getElementById('logoutButton');

   
    if (logoutButton) {
        logoutButton.addEventListener('click', showAccountPopup);
    }
});

async function checkAuthAndInitApp() {
    try {
        const authResponse = await fetch('/todos'); 
        if (authResponse.status === 200) {
            console.log("User is authenticated");
            await initApp();
            setupEventListeners();
            setupFilterListener();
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


async function initApp() {
    try {
        const tasks = await fetchTasks();
        const categories = await fetchCategories();
        window.allCategories = categories;
        renderTaskList(tasks, categories);
        renderCategoryForm(categories);

    } catch (error) {
        console.error('Initialization failed:', error);
        
    }
}


async function fetchTasks() {
    const response = await fetch('/todos');
    if (!response.ok) {
        const message = await response.text();
        throw new Error(`HTTP error! status: ${response.status}, message: ${message}`);
    }
    return await response.json();
}


async function fetchCategories() {
    const response = await fetch('/categories');
    if (!response.ok) {
        const message = await response.text();
        throw new Error(`HTTP error! status: ${response.status}, message: ${message}`);
    }
    return await response.json();
}


function renderTaskList(tasks, categories) {
    const allTasksList = document.getElementById('allTasksList');
    allTasksList.innerHTML = '';
    const headerRow = createHeaderRow();
    allTasksList.appendChild(headerRow);
    tasks.forEach(task => {
        const listItem = createTaskListItem(task, categories);
        allTasksList.appendChild(listItem);
    });
    attachEventListenersToTasks();
}


function createHeaderRow() {
    const headerRow = document.createElement('li');
    headerRow.classList.add('task-header-grid');
    headerRow.innerHTML = `
        <span class="col-checkbox"></span>
        <span class="col-task"><i class="fa fa-tasks"></i> Task</span>
        <span class="col-deadline"><i class="fa fa-calendar"></i> Deadline</span>
        <span class="col-status"><i class="fa fa-flag"></i> Status</span>
        <span class="col-category"><i class="fa fa-folder"></i> Category</span>
        <span class="col-description"><i class="fa fa-file-alt"></i> Description</span>
        <span class="col-comments"><i class="fa fa-comments"></i> Comments</span>
        <span class="col-delete"><i class="fa fa-trash"></i> Delete</span>
    `;
    return headerRow;
}

function createTaskListItem(task, categories) {
    const listItem = document.createElement('li');
    listItem.classList.add('task-row-grid');
    listItem.dataset.id = task.id;

    const categoryOptions = categories.map(category => `
        <option value="${category.id}" ${task.categoryId === category.id ? 'selected' : ''} style="background-color: ${getCategoryColor(category.name)}; color: black;">${category.name}</option>
    `).join('');

    listItem.innerHTML = `
        <span class="col-checkbox"><input type="checkbox" ${task.status === 'done' ? 'checked' : ''} data-id="${task.id}" onchange="handleCheckboxChange(this)"></span>
        <span class="col-task task-title ${task.status === 'done' ? 'done' : ''}" data-task-id="${task.id}"><a href="/todo/${task.id}">${task.title}</a></span>
        <span class="col-deadline">${task.deadline ? new Date(task.deadline).toLocaleDateString() : ''}</span>
        <span class="col-status-box">
            <select data-task-id="${task.id}" class="status-dropdown" style="background-color: ${getStatusColor(task.status)}; color: white;">
                <option value="not started" ${task.status === 'not started' ? 'selected' : ''} style="background-color: ${getStatusColor('not started')}; color: black;">Not Started</option>
                <option value="in progress" ${task.status === 'in progress' ? 'selected' : ''} style="background-color: ${getStatusColor('in progress')}; color: black;">In Progress</option>
                <option value="done" ${task.status === 'done' ? 'selected' : ''} style="background-color: ${getStatusColor('done')}; color: black;">Done</option>
            </select>
        </span>
        <span class="col-category-box">
            <select data-task-id="${task.id}" class="category-dropdown" style="background-color: ${getCategoryColor(task.category ? task.category.name : null)}; color: black;">
                <option value="" style="background-color: gray; color: white;">No Category</option>
                ${categoryOptions}
            </select>
        </span>
        <span class="col-description">${task.description ? task.description.substring(0, 50) + '...' : ''}</span>
        <span class="col-comments"><a href="/todo/${task.id}">View</a></span>
        <span class="col-delete"><button class="delete-btn" data-task-id="${task.id}">Delete</button></span>
    `;
    return listItem;
}

function attachEventListenersToTasks() {
    const allTasksList = document.getElementById('allTasksList');

    allTasksList.addEventListener('change', async (event) => {
        const target = event.target;

        if (target.classList.contains('category-dropdown')) {
            const taskId = target.dataset.taskId;
            const newCategoryId = target.value === '' ? null : parseInt(target.value);
            await updateTaskCategoryViaDropdown(taskId, newCategoryId);
        } else if (target.classList.contains('status-dropdown')) {
            const taskId = target.dataset.taskId;
            const newStatus = target.value;
            await updateTaskStatusViaDropdown(taskId, newStatus);
        } else if (target.type === 'checkbox') {
            handleCheckboxChange(target);
        }
    });

    allTasksList.addEventListener('click', async (event) => {
        const target = event.target;
        if (target.classList.contains('delete-btn')) {
            const taskIdToDelete = target.dataset.taskId;
            const success = await deleteTask(taskIdToDelete);
            if (success) {
                const tasks = await fetchTasks();
                const categories = await fetchCategories();
                renderTaskList(tasks, categories);
            }
        }
    });
}

async function handleCheckboxChange(checkbox) {
    const taskId = checkbox.dataset.id;
    const newStatus = checkbox.checked ? 'done' : 'not started';
    const response = await updateTaskStatus(taskId, newStatus);
    if (response && response.id) {
        console.log(`Task ${taskId} status updated to ${newStatus}`);
        const taskTitle = document.querySelector(`[data-task-id="${taskId}"]`);
        if (taskTitle) {
            taskTitle.classList.toggle('done', checkbox.checked);
        }
    } else {
        console.error('Failed to update task status on the server.');
        checkbox.checked = !checkbox.checked;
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
            const message = await response.text();
            console.error(`Failed to update task ${taskId} status: ${response.status} - ${message}`);
            return null;
        }
        return await response.json();
    } catch (error) {
        console.error(`Error updating task ${taskId} status:`, error);
        return null;
    }
}


async function updateTaskStatusViaDropdown(taskId, status) {
    const response = await updateTaskStatus(taskId, status);
    if (response && response.id) {
        console.log(`Task ${taskId} status updated to ${status}`);
        const dropdown = document.querySelector(`[data-task-id="${taskId}"].status-dropdown`);
        if (dropdown) {
            dropdown.style.backgroundColor = getStatusColor(status);
        }
    } else {
        console.error('Failed to update task status on the server.');
        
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
            const message = await response.text();
            console.error(`Failed to update task ${taskId} category: ${response.status} - ${message}`);
            return null;
        }
        return await response.json();
    } catch (error) {
        console.error(`Error updating task ${taskId} category:`, error);
        return null;
    }
}


async function updateTaskCategoryViaDropdown(taskId, categoryId) {
    const response = await updateTaskCategory(taskId, categoryId);
    if (response && response.id) {
        console.log(`Task ${taskId} category updated to ${categoryId}`);
        const tasks = await fetchTasks();
        const categories = await fetchCategories();
        renderTaskList(tasks, categories);
    } else {
        console.error('Failed to update task category on the server.');
        
    }
}


async function deleteTask(taskId) {
    try {
        const response = await fetch(`/todos/${taskId}`, {
            method: 'DELETE',
        });
        if (!response.ok) {
            const message = await response.text();
            console.error(`Failed to delete task ${taskId}: ${response.status} - ${message}`);
            return false;
        }
        const data = await response.json();
        console.log(data.message);
        return true;
    } catch (error) {
        console.error(`Error deleting task ${taskId}:`, error);
        return false;
    }
}

function renderCategoryForm(categories) {
    const categoryDropdown = document.getElementById('categoryId');
    categoryDropdown.innerHTML = '<option value="">No Category</option>';
    categories.forEach(category => {
        const option = document.createElement('option');
        option.value = category.id;
        option.textContent = category.name;
        categoryDropdown.appendChild(option);
    });
}

async function addTask(taskData) {
    try {
        const response = await fetch('/todos', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(taskData),
        });
        if (!response.ok) {
            const message = await response.text();
            throw new Error(`Failed to add task: ${response.status} - ${message}`);
        }
        return await response.json();
    } catch (error) {
        console.error('Error adding task:', error);
        return null;
    }
}


async function handleAddTaskSubmit(event) {
    event.preventDefault();
    const title = document.getElementById('title').value.trim();
    const description = document.getElementById('description').value.trim();
    const deadline = document.getElementById('deadline').value;
    const categoryId = document.getElementById('categoryId').value === '' ? null : parseInt(document.getElementById('categoryId').value);
    const status = 'not started';

    if (!title) {
        alert('Title is required.');
        return;
    }

    const newTask = { title, description, deadline, categoryId, status };
    const addedTask = await addTask(newTask);

    if (addedTask && addedTask.id) {
        const addTaskModal = document.getElementById('addTaskModal');
        addTaskModal.style.display = 'none';
        document.getElementById('addTaskForm').reset();
        hideNewCategoryInput();
        const tasks = await fetchTasks();
        const categories = await fetchCategories();
        renderTaskList(tasks, categories);
    } else {
        alert('Failed to add task.');
    }
}


function setupEventListeners() {
    const addTaskButton = document.getElementById('addTaskButton');
    const addTaskModal = document.getElementById('addTaskModal');
    const closeButton = addTaskModal.querySelector('.close-button');
    const addTaskForm = document.getElementById('addTaskForm');

    addTaskButton.addEventListener('click', () => {
        addTaskModal.style.display = 'block';
    });

    closeButton.addEventListener('click', () => {
        addTaskModal.style.display = 'none';
        addTaskForm.reset();
        hideNewCategoryInput();
    });

    window.addEventListener('click', (event) => {
        if (event.target === addTaskModal) {
            addTaskModal.style.display = 'none';
            addTaskForm.reset();
            hideNewCategoryInput();
        }
    });

    addTaskForm.addEventListener('submit', handleAddTaskSubmit);
    setupAddCategoryInForm();
}


function getStatusColor(status) {
    switch (status) {
        case 'done': return '#3E3F5B';
        case 'in progress': return '#6F826A';
        case 'not started': return '#BF9264';
        default: return '#3498db';
    }
}


function getCategoryColor(category) {
    if (!category) return 'gray';
    const colors = ['#FBF8CC', '#FDE4CF', '#CFBAF0', '#FFCFD2', '#F1C0E8', '#A3C4F3', '#90DBF4', '#8EECF5',  '#98F5E1', '#B9FBC0'];
    let index = 0;
    if (window.allCategories && window.allCategories.length > 0) {
        const categoryIndex = window.allCategories.findIndex(cat => cat.name === category);
        if (categoryIndex !== -1) {
            index = categoryIndex % colors.length;
        }
    }
    return colors[index];
}


function setupAddCategoryInForm() {
    const addCategoryFormBtn = document.getElementById('addCategoryFormBtn');
    const newCategoryInputContainer = document.getElementById('newCategoryInputContainer');
    const newCategoryNameForm = document.getElementById('newCategoryNameForm');
    const saveNewCategoryFormBtn = document.getElementById('saveNewCategoryFormBtn');
    const cancelNewCategoryFormBtn = document.getElementById('cancelNewCategoryFormBtn');
    const categoryDropdown = document.getElementById('categoryId');

    addCategoryFormBtn.addEventListener('click', () => {
        newCategoryInputContainer.style.display = 'block';
    });

    cancelNewCategoryFormBtn.addEventListener('click', () => {
        hideNewCategoryInput();
    });

    saveNewCategoryFormBtn.addEventListener('click', async () => {
        const newCategoryName = newCategoryNameForm.value.trim();
        if (newCategoryName) {
            const newCategory = await addCategory(newCategoryName);
            if (newCategory) {
                const option = document.createElement('option');
                option.value = newCategory.id;
                option.textContent = newCategory.name;
                categoryDropdown.appendChild(option);
                categoryDropdown.value = newCategory.id;
                const tasks = await fetchTasks();
                const categories = await fetchCategories();
                renderTaskList(tasks, categories);
                hideNewCategoryInput();
                newCategoryNameForm.value = '';
            }
        } else {
            alert('Please enter a category name.');
        }
    });
}

function hideNewCategoryInput() {
    const newCategoryInputContainer = document.getElementById('newCategoryInputContainer');
    newCategoryInputContainer.style.display = 'none';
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
            const message = await response.text();
            throw new Error(`Failed to add category: ${response.status} - ${message}`);
        }
        return await response.json();
    } catch (error) {
        console.error('Error adding category:', error);
        return null;
    }
}
