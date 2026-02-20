//common.js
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
async function handleAddTaskSubmit(event) {
    event.preventDefault(); 

    const title = document.getElementById('title').value.trim();
    const description = document.getElementById('description').value.trim();
    const deadline = document.getElementById('deadline').value;
    const categoryId = document.getElementById('categoryId').value;
    const status = 'not started'; 

    if (!title) {
        alert('Title is required');
        return;
    }

    const newTaskData = {
        title,
        description,
        deadline,
        categoryId: categoryId === '' ? null : categoryId,
        status,
    };

    try {
        const response = await fetch('/todos', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(newTaskData),
        });

        if (!response.ok) {
            throw new Error(`Failed to add task: ${response.status}`);
        }

        const newTask = await response.json(); 

       
        const categories = window.allCategories;
        const newTaskListItem = createTaskListItem(newTask, categories);
        const allTasksList = document.getElementById('allTasksList');
        allTasksList.appendChild(newTaskListItem);  

       
        attachEventListenersToSingleTask(newTaskListItem);

        document.getElementById('addTaskForm').reset();
        document.getElementById('addTaskModal').style.display = 'none';
        hideNewCategoryInput();

    } catch (error) {
        console.error('Error adding task:', error);
        alert('Failed to add task. Please try again.'); 
    }
}

function attachEventListenersToSingleTask(listItem) {
      const categoryDropdown = listItem.querySelector('.category-dropdown');
        if (categoryDropdown) {
            categoryDropdown.addEventListener('click', (event) => event.stopPropagation());
            categoryDropdown.addEventListener('change', async (event) => {
                const taskId = event.target.dataset.taskId;
                const newCategoryId = event.target.value === '' ? null : parseInt(event.target.value);
                await updateTaskCategoryViaDropdown(taskId, newCategoryId);
            });
        }

        const deleteButton = listItem.querySelector('.col-delete .delete-btn');
        if(deleteButton){
             deleteButton.addEventListener('click', async (event) => {
                event.stopPropagation();
                const taskIdToDelete = event.target.dataset.taskId;
                if (confirm('Are you sure you want to delete this task?')) {
                    const success = await deleteTask(taskIdToDelete);
                    if (success) {
                        await loadAllTasks(); 
                    }
                }
            });
        }


        const checkbox = listItem.querySelector('input[type="checkbox"]');
        if(checkbox){
             checkbox.addEventListener('click', (event) => event.stopPropagation());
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


let accountPopup; 

async function showAccountPopup() {
    if (!accountPopup) {
        accountPopup = document.createElement('div');
        accountPopup.id = 'account-popup';
        accountPopup.style.cssText = `
            position: fixed;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            background-color: white;
            padding: 20px;
            border: 1px solid #ccc;
            box-shadow: 0 4px 8px rgba(0, 0, 0, 0.1);
            z-index: 1000;
            border-radius: 8px;
        `;
        document.body.appendChild(accountPopup);
    }

    
    const user = await fetchCurrentUser(); 
    if (!user) {
        alert("Could not retrieve user data");
        return;
    }

    accountPopup.innerHTML = `
        <h3>Account Information</h3>
        <p>Username: ${user.username}</p>
        <div style="display: flex; gap: 10px; margin-top: 10px;">
            <button id="logout-button">Logout</button>
            <button id="go-to-delete-account">Delete Account</button> 
            <button id="close-account-popup">Close</button>
        </div>
    `;

    const logoutButton = document.getElementById('logout-button');
    const goToDeleteAccountButton = document.getElementById('go-to-delete-account'); 
    const closeButton = document.getElementById('close-account-popup');

    logoutButton.addEventListener('click', () => {
        handleLogout();
        closeAccountPopup();
    });

    
    goToDeleteAccountButton.addEventListener('click', () => {
        window.location.href = 'deleteAccount'; 
        closeAccountPopup(); 
    });

    closeButton.addEventListener('click', () => {
        closeAccountPopup();
    });



}

function closeAccountPopup() {
    if (accountPopup) {
        accountPopup.style.display = 'none';
    }
}


async function fetchCurrentUser() {
    try {
        const response = await fetch('/user'); 
        if (!response.ok) {
            throw new Error(`Failed to fetch user data: ${response.status}`);
        }
        const userData = await response.json();
        return { username: userData.username };
    } catch (error) {
        console.error('Error fetching current user:', error);
        alert('Failed to fetch user data. Please check your connection.');
        return null; 
    }
}



async function handleLogout() {
    if (confirm("Are you sure you want to log out?")) { 
        try {
            const response = await fetch('/logout');
            const data = await response.json();
            if (data.message === 'Logout successful') {
                window.location.href = '/login';
            } else {
                console.error('Logout failed:', data);
                alert('Logout failed. Please try again.');
            }
        } catch (error) {
            console.error('Error during logout:', error);
            alert('Error during logout. Please check your connection.');
        }
    }
}

