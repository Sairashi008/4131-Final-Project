const loginForm = document.getElementById('loginForm');
const errorParagraph = document.getElementById('error');
const usernameInput = document.getElementById('username');
const passwordInput = document.getElementById('password');
const continueAsGuestButton = document.getElementById('continueAsGuest');

loginForm.addEventListener('submit', async (event) => {
    event.preventDefault();

    const username = usernameInput.value;
    const password = passwordInput.value;

    try {
        const response = await fetch('/login', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ username, password }),
        });

        const data = await response.json();

        if (data.status === 'success') {
            window.location.href = '/';
        } else {
            errorParagraph.textContent = 'Login Error: Try Again';
            errorParagraph.style.display = 'block';
            passwordInput.value = '';
            usernameInput.value = '';
        }
    } catch (error) {
        console.error('Login failed:', error);
        errorParagraph.textContent = 'Login Error: Network problem. Try again later.';
        errorParagraph.style.display = 'block';
        passwordInput.value = '';
        usernameInput.value = '';
    }
});

if (continueAsGuestButton) {
    continueAsGuestButton.addEventListener('click', async () => {
        try {
            const response = await fetch('/login', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ username: 'guest', password: '' }),
            });

            const data = await response.json();

            if (data.status === 'success') {
                window.location.href = '/';
            } else {
                errorParagraph.textContent = 'Guest Login Error:  Please try again.';
                errorParagraph.style.display = 'block';
            }
        } catch (error) {
            console.error('Guest login failed:', error);
            errorParagraph.textContent = 'Guest Login Error: Network problem. Try again later.';
            errorParagraph.style.display = 'block';
        }
    });
}