const deleteAccountBtn = document.getElementById('deleteAccountBtn');
const messageParagraph = document.getElementById('message');
const errorParagraph = document.getElementById('error');

deleteAccountBtn.addEventListener('click', async () => {
    if (confirm('Are you sure you want to delete your account? This action cannot be undone.')) {
        try {
            const response = await fetch('/deleteAccount', {
                method: 'DELETE',
            });

            const data = await response.json();

            if (response.ok && data.message) {
                messageParagraph.textContent = data.message;
                messageParagraph.style.display = 'block';
                setTimeout(() => {
                    window.location.href = '/login';
                }, 2000);
            } else {
                errorParagraph.textContent = data.error || 'Failed to delete account.';
                errorParagraph.style.display = 'block';
            }
        } catch (error) {
            console.error('Error deleting account:', error);
            errorParagraph.textContent = 'Error deleting account: Network problem. Please try again later.';
            errorParagraph.style.display = 'block';
        }
    }
});