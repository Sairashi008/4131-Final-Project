const signupForm = document.getElementById('signupForm');
const errorParagraph = document.getElementById('error');
const newUsernameInput = document.getElementById('newUsername');
const newPasswordInput = document.getElementById('newPassword');

signupForm.addEventListener('submit', async (event) => {
    event.preventDefault();

    const username = newUsernameInput.value;
    const password = newPasswordInput.value;

    try {
        const response = await fetch('/signup', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ username, password }),
        });

        const data = await response.json();

        if (data.status === 'success') {
            window.location.href = '../html/login.html';
        } else {
            errorParagraph.textContent = data.message || 'Sign Up Error: Please try again.';
            errorParagraph.style.display = 'block';
            newPasswordInput.value = ''; 
        }
    } catch (error) {
        console.error('Sign up failed:', error);
        errorParagraph.textContent = 'Sign Up Error: Network problem. Try again later.';
        errorParagraph.style.display = 'block';
        newPasswordInput.value = '';
    }
});