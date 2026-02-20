// js/status.js
document.addEventListener('DOMContentLoaded', () => {
    loadTasksByStatus();
    loadCategoriesForForm();

    const logoutButton = document.getElementById('logoutButton');
    if (logoutButton) {
        logoutButton.addEventListener('click', showAccountPopup);
    }
});

async function loadTasksByStatus() {
    const tasks = await fetchTasks();
    const categories = await fetchCategories();
    if (tasks) {
        const notStartedColumn = document.querySelector('#not-started-column .task-list');
        const inProgressColumn = document.querySelector('#in-progress-column .task-list');
        const doneColumn = document.querySelector('#done-column .task-list');

        notStartedColumn.innerHTML = '';
        inProgressColumn.innerHTML = '';
        doneColumn.innerHTML = '';

        tasks.forEach(task => {
            const listItem = createTaskCardWithDetails(task, categories);
            if (task.status === 'not started') {
                notStartedColumn.appendChild(listItem);
            } else if (task.status === 'in progress') {
                inProgressColumn.appendChild(listItem);
            } else if (task.status === 'done') {
                doneColumn.appendChild(listItem);
            }
        });
        initializeStatusDragAndDrop();
    }
}

function createTaskCardWithDetails(task, categories) {
    const listItem = document.createElement('li');
    listItem.dataset.id = task.id;
    listItem.draggable = true;
    listItem.innerHTML = `
        <h4>${task.title}</h4>
        ${task.description ? `<p class="description">${task.description}</p>` : ''}
        <p class="category">${task.categoryId ? `Category: ${categories.find(cat => cat.id === task.categoryId)?.name || 'Unknown Category'}` : 'No Category'}</p>
        ${task.deadline ? `<p class="deadline">Deadline: ${new Date(task.deadline).toLocaleString()}</p>` : ''}
    `;
    return listItem;
}

function initializeStatusDragAndDrop() {
    if (typeof Sortable !== 'undefined') {
        const notStartedList = document.querySelector('#not-started-column .task-list');
        const inProgressList = document.querySelector('#in-progress-column .task-list');
        const doneList = document.querySelector('#done-column .task-list');

        const lists = [notStartedList, inProgressList, doneList];

        lists.forEach(list => {
            Sortable.create(list, {
                group: 'status',
                draggable: 'li',
                onEnd: async function (evt) {
                    const taskId = evt.item.dataset.id;
                    let newStatus = '';
                    if (evt.to === notStartedList) {
                        newStatus = 'not started';
                    } else if (evt.to === inProgressList) {
                        newStatus = 'in progress';
                    } else if (evt.to === doneList) {
                        newStatus = 'done';
                    }

                    try {
                        const success = await updateTaskStatus(taskId, newStatus);
                        if (success) {
                            console.log(`Task ${taskId} status updated to ${newStatus}`);
                        } else {
                            console.error('Failed to update task status on the server.');
                            evt.from.insertBefore(evt.item, evt.oldIndex === undefined ? null : evt.from.children[evt.oldIndex]);
                            loadTasksByStatus();
                        }
                    } catch (error) {
                         console.error('Error updating task status:', error);
                         evt.from.insertBefore(evt.item, evt.oldIndex === undefined ? null : evt.from.children[evt.oldIndex]);
                         loadTasksByStatus();
                    }
                }
            });
        });
    } else {
        console.error('Sortable library was not loaded.');
    }
}
const addTaskModal = document.getElementById('addTaskModal');
const closeButton = addTaskModal.querySelector('.close-button');
const addTaskForm = document.getElementById('addTaskForm');
const addTaskToColumnButtons = document.querySelectorAll('.add-task-to-column-btn');

addTaskToColumnButtons.forEach(button => {
    button.addEventListener('click', (event) => {
        const status = event.target.dataset.status;
        document.getElementById('status').value = status;
        addTaskModal.style.display = 'block';
    });
});

closeButton.addEventListener('click', () => {
    addTaskModal.style.display = 'none';
    addTaskForm.reset();
});

window.addEventListener('click', (event) => {
    if (event.target === addTaskModal) {
        addTaskModal.style.display = 'none';
        addTaskForm.reset();
    }
});

addTaskForm.addEventListener('submit', handleAddTaskSubmit);