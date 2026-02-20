document.addEventListener('DOMContentLoaded', () => {
    const todoDetailsDiv = document.getElementById('todo-details');
    const titleElement = document.querySelector('#todo-details h1');
    const descriptionTextSpan = document.getElementById('description-text');
    const editDescriptionButton = document.getElementById('edit-description-button');
    const descriptionEditArea = document.getElementById('description-edit-area');
    const saveDescriptionButton = document.getElementById('save-description-button');
    const cancelEditButton = document.getElementById('cancel-edit-button');
    const deadlineSpan = document.getElementById('deadline');
    const categorySpan = document.getElementById('category');
    const statusSpan = document.getElementById('status');
    const commentsListDiv = document.getElementById('comments-list');
    const addCommentForm = document.getElementById('add-comment-form');
    const newCommentTextarea = document.getElementById('new-comment-text');

    const todoId = window.location.pathname.split('/').pop();
    let currentEditableElement = null;
    let originalValue = null;

    async function loadTodoDetails() {
        try {
            const response = await fetch(`/todos/${todoId}`);
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            const data = await response.json();
            const todo = data;
            const comments = data.comments || [];

            titleElement.textContent = todo.title;
            descriptionTextSpan.textContent = todo.description || 'No description';
            descriptionEditArea.value = todo.description || '';
            deadlineSpan.textContent = todo.deadline ? new Date(todo.deadline).toLocaleDateString() : 'No deadline';
            categorySpan.textContent = todo.category?.name || 'No category';
            statusSpan.textContent = todo.status;

            commentsListDiv.innerHTML = '';
            if (comments.length > 0) {
                comments.forEach(comment => {
                    const commentDiv = document.createElement('div');
                    commentDiv.classList.add('comment');
                    commentDiv.innerHTML = `<div><p>${comment.text}</p><small>Created at: ${new Date(comment.createdAt).toLocaleString()}</small></div><button class="delete-comment-btn" data-comment-id="${comment.id}">Delete</button>`;
                    commentsListDiv.appendChild(commentDiv);
                });
            } else {
                commentsListDiv.innerHTML = '<p>No comments yet.</p>';
            }

            const deleteButtons = document.querySelectorAll('.delete-comment-btn');
            deleteButtons.forEach(button => {
                button.addEventListener('click', async (event) => {
                    const commentIdToDelete = event.target.dataset.commentId;
                    if (confirm('Are you sure?')) await deleteComment(commentIdToDelete);
                });
            });

            const deleteTodoButton = document.createElement('button');
            deleteTodoButton.textContent = 'Delete Task';
            deleteTodoButton.classList.add('delete-btn');
            deleteTodoButton.addEventListener('click', handleDeleteTodo);
            todoDetailsDiv.appendChild(deleteTodoButton);

            const editDescriptionContainer = document.querySelector('.edit-description-container');
            if (editDescriptionContainer) editDescriptionContainer.style.display = 'none';

            editDescriptionButton.addEventListener('click', () => {
                descriptionTextSpan.style.display = 'none';
                editDescriptionButton.style.display = 'none';
                if (editDescriptionContainer) {
                    editDescriptionContainer.style.display = 'block';
                    descriptionEditArea.focus();
                }
                originalValue = descriptionTextSpan.textContent;
                console.log('Edit clicked. originalValue:', originalValue);
            });

            saveDescriptionButton.addEventListener('click', () => {
                const newValue = descriptionEditArea.value.trim();
                console.log('Save clicked. newValue:', newValue, 'originalValue:', originalValue);
                if (newValue !== originalValue) {
                    updateTodo('description', newValue).then(success => {
                        console.log('updateTodo success:', success);
                        if (success) {
                            descriptionTextSpan.textContent = newValue;
                        } else {
                            alert('Failed to update description.');
                        }
                        resetDescriptionEditUI();
                    });
                } else {
                    resetDescriptionEditUI();
                }
            });

            cancelEditButton.addEventListener('click', () => {
                resetDescriptionEditUI();
            });

            makeElementEditable(titleElement, 'title');
            makeElementEditable(deadlineSpan, 'deadline', 'datetime-local');
            makeCategoryEditable(categorySpan, 'categoryId');
            makeStatusEditable(statusSpan, 'status');

        } catch (error) {
            console.error('Error loading details:', error);
            todoDetailsDiv.innerHTML = '<p>Error loading details.</p>';
            commentsListDiv.innerHTML = '';
        }
    }

    function resetDescriptionEditUI() {
        descriptionTextSpan.style.display = 'inline';
        editDescriptionButton.style.display = 'inline';
        const editContainer = document.querySelector('.edit-description-container');
        if (editContainer) editContainer.style.display = 'none';
        originalValue = null;
    }

    function makeElementEditable(element, field, type = 'text') {
        element.style.cursor = 'pointer';
        element.addEventListener('click', (event) => {
            event.stopPropagation();
            if (currentEditableElement && currentEditableElement !== element) revertEditableElement();
            if (currentEditableElement) return;

            originalValue = element.textContent;
            currentEditableElement = element;

            let inputElement = document.createElement(type === 'textarea' ? 'textarea' : 'input');
            inputElement.type = type === 'datetime-local' ? 'datetime-local' : 'text';
            if (type === 'textarea') inputElement.rows = 4;
            inputElement.value = originalValue;
            element.textContent = '';
            element.appendChild(inputElement);
            inputElement.focus();

            inputElement.addEventListener('blur', () => handleEditBlur(element, field, inputElement.value.trim(), originalValue));
            inputElement.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') inputElement.blur();
                if (e.key === 'Escape') revertEditableElement();
            });
        });
    }

    function makeCategoryEditable(element, field) {
        element.style.cursor = 'pointer';
        element.addEventListener('click', async (event) => {
            event.stopPropagation();
            if (currentEditableElement && currentEditableElement !== element) revertEditableElement();
            if (currentEditableElement) return;

            originalValue = element.textContent;
            currentEditableElement = element;

            const selectElement = document.createElement('select');
            selectElement.innerHTML = '<option value="">No Category</option>';
            const categories = await fetch('/categories').then(res => res.json());
            categories.forEach(cat => selectElement.innerHTML += `<option value="${cat.id}" ${originalValue === cat.name ? 'selected' : ''}>${cat.name}</option>`);

            element.textContent = '';
            element.appendChild(selectElement);
            selectElement.focus();

            selectElement.addEventListener('blur', () => handleEditBlur(element, field, selectElement.value, originalValue, (val) => categories.find(c => c.id === parseInt(val))?.name || 'No category'));
            selectElement.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') selectElement.blur();
                if (e.key === 'Escape') revertEditableElement();
            });
        });
    }

    function makeStatusEditable(element, field) {
        element.style.cursor = 'pointer';
        element.addEventListener('click', (event) => {
            event.stopPropagation();
            if (currentEditableElement && currentEditableElement !== element) revertEditableElement();
            if (currentEditableElement) return;

            originalValue = element.textContent;
            currentEditableElement = element;

            const selectElement = document.createElement('select');
            ['not started', 'in progress', 'done'].forEach(status => selectElement.innerHTML += `<option value="${status}" ${originalValue.toLowerCase() === status ? 'selected' : ''}>${status.charAt(0).toUpperCase() + status.slice(1)}</option>`);

            element.textContent = '';
            element.appendChild(selectElement);
            selectElement.focus();

            selectElement.addEventListener('blur', () => handleEditBlur(element, field, selectElement.value, originalValue, (val) => val));
            selectElement.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') selectElement.blur();
                if (e.key === 'Escape') revertEditableElement();
            });
        });
    }

    function revertEditableElement() {
        if (currentEditableElement) {
            currentEditableElement.innerHTML = originalValue;
            currentEditableElement = null;
            originalValue = null;
        }
    }

    async function handleEditBlur(element, field, newValue, oldValue, displayFormatter = (val) => val) {
        revertEditableElement();
        if (newValue !== oldValue) {
            const success = await updateTodo(field, newValue);
            if (success) {
                element.textContent = displayFormatter(newValue);
            } else {
                alert(`Failed to update ${field}.`);
                element.textContent = displayFormatter(oldValue);
            }
        } else {
            element.textContent = displayFormatter(oldValue);
        }
    }

    function formatDateForInput(date) {
        const year = date.getFullYear();
        const month = ('0' + (date.getMonth() + 1)).slice(-2);
        const day = ('0' + date.getDate()).slice(-2);
        const hours = ('0' + date.getHours()).slice(-2);
        const minutes = ('0' + date.getMinutes()).slice(-2);
        return `${year}-${month}-${day}T${hours}:${minutes}`;
    }

    async function updateTodo(field, value) {
        try {
            const response = await fetch(`/todos/${todoId}`, {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ [field]: value }),
            });
            return response.ok;
        } catch (error) {
            console.error(`Error updating ${field}:`, error);
            return false;
        }
    }

    addCommentForm.addEventListener('submit', async (event) => {
        event.preventDefault();
        const commentText = newCommentTextarea.value.trim();
        if (commentText) {
            try {
                const response = await fetch(`/todos/${todoId}/comments`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({ text: commentText }),
                });
                if (response.ok) {
                    newCommentTextarea.value = '';
                    loadTodoDetails();
                } else {
                    const errorData = await response.json();
                    alert(`Failed to add comment: ${errorData?.error || 'Unknown error'}`);
                }
            } catch (error) {
                console.error('Error adding comment:', error);
                alert('Failed to add comment.');
            }
        } else {
            alert('Please enter a comment.');
        }
    });

    async function deleteComment(commentId) {
        try {
            const response = await fetch(`/comments/${commentId}`, {
                method: 'DELETE',
            });
            if (response.ok) {
                loadTodoDetails();
            } else {
                const errorData = await response.json();
                alert(`Failed to delete comment: ${errorData?.error || 'Unknown error'}`);
            }
        } catch (error) {
            console.error('Error deleting comment:', error);
            alert('Failed to delete comment.');
        }
    }

    async function handleDeleteTodo() {
        if (!confirm('Are you sure you want to delete this task?')) {
            return;
        }
        try {
            const response = await fetch(`/todos/${todoId}`, {
                method: 'DELETE',
            });
            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(`Failed to delete task: ${errorData.error || `HTTP error! status: ${response.status}`}`);
            }
            alert('Task deleted successfully!');
            window.location.href = '/';
        } catch (error) {
            console.error('Error deleting task:', error);
            alert(error.message);
        }
    }

    loadTodoDetails();
});