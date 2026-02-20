const express = require('express');
const mysql = require('mysql');
const path = require('path');
const bodyParser = require('body-parser');
const session = require('express-session');
const bcrypt = require('bcrypt');

const app = express();
const port = 3000;

app.use(express.static(path.join(__dirname, 'static')));
app.use(bodyParser.urlencoded({ extended: false }));
app.use(bodyParser.json());
app.set('view engine', 'pug');
app.set('views', path.join(__dirname, 'views'));

app.use(session({
    secret: 'your_secret_key',
    resave: false,
    saveUninitialized: true
}));

require('dotenv').config(); 

const db = mysql.createConnection({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    port: process.env.DB_PORT
});


db.connect((err) => {
    if (err) {
        console.error('Error connecting to MySQL database:', err);
        return;
    }
    console.log('Connected to MySQL database');
});

function isLoggedIn(req, res, next) {
    if (req.session.userId) {
        next();
    } else {
        res.status(401).json({ error: 'Unauthorized' });
    }
}

app.get('/signup', (req, res) => {
    res.sendFile(path.join(__dirname, 'static', 'html', '../html/signup.html'));
});

app.post('/signup', async (req, res) => {
    const { username, password } = req.body;
    if (!username || !password) {
        return res.status(400).json({ error: 'Username and password are required' });
    }

    try {
        const hashedPassword = await bcrypt.hash(password, 10);
        const sql = 'INSERT INTO users (username, password) VALUES (?, ?)';
        db.query(sql, [username, hashedPassword], (err, result) => {
            if (err) {
                if (err.code === 'ER_DUP_ENTRY') {
                    return res.status(409).json({ error: 'Username already exists' });
                }
                console.error('Error creating user:', err);
                return res.status(500).json({ error: 'Failed to create user' });
            }
            req.session.userId = result.insertId;
            res.status(201).json({ message: 'Account created successfully', userId: result.insertId });
        });
    } catch (error) {
        console.error('Error hashing password:', error);
        res.status(500).json({ error: 'Failed to create user' });
    }
});

app.get('/login', (req, res) => {
    res.sendFile(path.join(__dirname, 'static', 'html', '../html/login.html'));
});

app.post('/login', async (req, res) => {
        const { username, password } = req.body;

        if (username === 'guest') {
          const sql = 'SELECT id, username FROM users WHERE username = ?';
          db.query(sql, [username], (err, results) => {
            if (err) {
              console.error('Error during guest login:', err);
              return res.status(500).json({ error: 'Login failed' });
            }
            if (results.length === 0) {
              const insertSql = 'INSERT INTO users (username, password) VALUES (?, ?)';
              db.query(insertSql, ['guest', ''], (insertErr, insertResult) => {
                if (insertErr) {
                  console.error('Error creating guest user:', insertErr);
                  return res.status(500).json({ error: 'Login failed' });
                }
                req.session.userId = insertResult.insertId;
                return res.json({ status: 'success', message: 'Login successful', userId: insertResult.insertId });
              });
            } else {
              req.session.userId = results[0].id;
              return res.json({ status: 'success', message: 'Login successful', userId: results[0].id });
            }
          });
        } else {
            const sql = 'SELECT id, username, password FROM users WHERE username = ?';
            db.query(sql, [username], async (err, results) => {
                if (err) {
                    console.error('Error during login:', err);
                    return res.status(500).json({ error: 'Login failed' });
                }
                if (results.length === 0) {
                    return res.status(401).json({ error: 'Invalid credentials' });
                }
                const user = results[0];
                const passwordMatch = await bcrypt.compare(password, user.password);
                if (passwordMatch) {
                    req.session.userId = user.id;
                    res.json({ status: 'success', message: 'Login successful', userId: user.id });
                } else {
                    res.status(401).json({ error: 'Invalid credentials' });
                }
            });
        }
});

app.get('/logout', (req, res) => {
    req.session.destroy((err) => {
        if (err) {
            console.error('Error during logout:', err);
            return res.status(500).json({ error: 'Logout failed' });
        }
        res.json({ message: 'Logout successful' });
    });
});

app.get('/deleteAccount', isLoggedIn, (req, res) => {
    res.sendFile(path.join(__dirname, 'static', 'html', '../html/deleteAccount.html'));
});

app.delete('/deleteAccount', isLoggedIn, (req, res) => {
    const userId = req.session.userId;

    const checkUserSql = 'SELECT username FROM users WHERE id = ?';
    db.query(checkUserSql, [userId], (checkErr, checkResult) => {
        if (checkErr) {
            console.error('Error checking user to delete:', checkErr);
            return res.status(500).json({ error: 'Failed to delete account' });
        }

        if (checkResult.length > 0 && checkResult[0].username === 'guest') {
            return res.status(403).json({ error: 'Cannot delete the guest account' });
        }

        db.query('DELETE FROM todos WHERE userId = ?', [userId], (err) => {
            if (err) {
                console.error('Error deleting user\'s todos:', err);
                return res.status(500).json({ error: 'Failed to delete user\'s todos' });
            }
            const sql = 'DELETE FROM users WHERE id = ?';
            db.query(sql, [userId], (err, result) => {
                if (err) {
                    console.error('Error deleting account:', err);
                    return res.status(500).json({ error: 'Failed to delete account' });
                }
                if (result.affectedRows > 0) {
                    req.session.destroy((err) => {
                        if (err) {
                            console.error('Error during session destruction after account deletion:', err);
                        }
                        res.json({ message: 'Account deleted successfully' });
                    });
                } else {
                    res.status(404).json({ error: 'User not found' });
                }
            });
        });
    });
});

app.get('/todos', isLoggedIn, (req, res) => {
    const userId = req.session.userId;
    const sql = `
        SELECT
            t.*,
            c.id AS category_id,
            c.name AS category_name
        FROM
            todos t
        LEFT JOIN
            categories c ON t.categoryId = c.id
        WHERE
            t.userId = ?
        ORDER BY
            t.id DESC;
    `;
    db.query(sql, [userId], (err, results) => {
        if (err) {
            console.error('Error fetching todos:', err);
            res.status(500).json({ error: 'Failed to fetch to-do items' });
            return;
        }
        const todosWithCategory = results.map(todo => ({
            id: todo.id,
            title: todo.title,
            description: todo.description,
            deadline: todo.deadline,
            status: todo.status,
            categoryId: todo.categoryId,
            category: todo.category_id ? { id: todo.category_id, name: todo.category_name } : null,
        }));
        res.json(todosWithCategory);
    });
});

app.get('/todos/:id', isLoggedIn, (req, res) => {
    const todoId = req.params.id;
    const userId = req.session.userId;
    const sqlTodo = `
        SELECT
            t.*,
            c.id AS category_id,
            c.name AS category_name
        FROM
            todos t
        LEFT JOIN
            categories c ON t.categoryId = c.id
        WHERE
            t.id = ? AND t.userId = ?;
    `;
    const sqlComments = 'SELECT * FROM comments WHERE todoId = ? ORDER BY createdAt DESC';

    db.query(sqlTodo, [todoId, userId], (err, todoResult) => {
        if (err) {
            console.error('Error fetching todo:', err);
            return res.status(500).json({ error: 'Failed to fetch to-do item' });
        }
        if (todoResult.length === 0) {
            return res.status(404).json({ error: 'To-do item not found' });
        }
        const todo = todoResult[0];

        db.query(sqlComments, [todoId], (err, commentsResult) => {
            if (err) {
                console.error('Error fetching comments:', err);
                return res.status(500).json({ error: 'Failed to fetch comments' });
            }
            res.json({
                id: todo.id,
                title: todo.title,
                description: todo.description,
                deadline: todo.deadline,
                status: todo.status,
                categoryId: todo.categoryId,
                category: todo.category_id ? { id: todo.category_id, name: todo.category_name } : null,
                comments: commentsResult,
            });
        });
    });
});

app.post('/todos', isLoggedIn, (req, res) => {
    const { title, description, deadline, categoryId, status } = req.body;
    const userId = req.session.userId;
    const newTask = {
        title: title,
        description: description,
        deadline: deadline === '' ? null : deadline,
        categoryId: categoryId === '' ? null : categoryId,
        status: status,
        userId: userId
    };

    db.query('INSERT INTO todos SET ?', newTask, (err, result) => {
        if (err) {
            console.error('Error adding task:', err);
            return res.status(500).json({ error: 'Failed to add task to database' });
        }
        const newTaskId = result.insertId;
        db.query(`
            SELECT
                t.*,
                c.id AS category_id,
                c.name AS category_name
            FROM
                todos t
            LEFT JOIN
                categories c ON t.categoryId = c.id
            WHERE
                t.id = ? AND t.userId = ?;
        `, [newTaskId, userId], (err, newTaskResult) => {
            if (err) {
                console.error('Error fetching new task:', err);
                return res.status(500).json({ error: 'Task added, but failed to retrieve details' });
            }
            res.status(201).json(newTaskResult[0]);
        });
    });
});

app.post('/todos/:id/comments', isLoggedIn, (req, res) => {
    const todoId = req.params.id;
    const { text } = req.body;

    if (!text) {
        return res.status(400).json({ error: 'Comment text is required' });
    }

    const sql = 'INSERT INTO comments (todoId, text) VALUES (?, ?)';
    db.query(sql, [todoId, text], (err, result) => {
        if (err) {
            console.error('Error adding comment:', err);
            return res.status(500).json({ error: 'Failed to add comment' });
        }
        const newCommentId = result.insertId;
        db.query('SELECT * FROM comments WHERE id = ?', [newCommentId], (err, newCommentResult) => {
            if (err) {
                console.error('Error fetching new comment:', err);
                return res.status(500).json({ error: 'Failed to fetch new comment' });
            }
            res.status(201).json(newCommentResult[0]);
        });
    });
});

app.patch('/todos/:id', isLoggedIn, (req, res) => {
    const todoId = req.params.id;
    const userId = req.session.userId;
    const { title, description, deadline, categoryId, status } = req.body;
    const updates = [];
    const params = [];

    if (title) {
        updates.push('title = ?');
        params.push(title);
    }
    if (description !== undefined) {
        updates.push('description = ?');
        params.push(description);
    }
    if (deadline === '') {
        updates.push('deadline = ?');
        params.push(null);
    } else if (deadline !== undefined) {
        updates.push('deadline = ?');
        params.push(deadline);
    }
    if (categoryId !== undefined) {
        updates.push('categoryId = ?');
        params.push(categoryId === 'null' ? null : categoryId);
    }
    if (status) {
        updates.push('status = ?');
        params.push(status);
    }

    if (updates.length === 0) {
        return res.status(400).json({ error: 'No updates provided' });
    }

    const sql = `UPDATE todos SET ${updates.join(', ')} WHERE id = ? AND userId = ?`;
    params.push(todoId, userId);

    db.query(sql, params, (err, result) => {
        if (err) {
            console.error('Error updating todo:', err);
            res.status(500).json({ error: 'Failed to update to-do item' });
            return;
        }
        if (result.affectedRows === 0) {
            res.status(404).json({ error: 'To-do item not found or does not belong to user' });
            return;
        }
        db.query(`
            SELECT
                t.*,
                c.id AS category_id,
                c.name AS category_name
            FROM
                todos t
            LEFT JOIN
                categories c ON t.categoryId = c.id
            WHERE
                t.id = ? AND t.userId = ?;
        `, [todoId, userId], (err, updatedTodoResult) => {
            if (err) {
                console.error('Error fetching updated todo:', err);
                return res.status(500).json({ error: 'Failed to fetch updated to-do item' });
            }
            res.json(updatedTodoResult[0]);
        });
    });
});

app.delete('/todos/:id', isLoggedIn, (req, res) => {
    const todoId = req.params.id;
    const userId = req.session.userId;
    const sql = 'DELETE FROM todos WHERE id = ? AND userId = ?';
    db.query(sql, [todoId, userId], (err, result) => {
        if (err) {
            console.error('Error deleting todo:', err);
            res.status(500).json({ error: 'Failed to delete to-do item' });
            return;
        }
        if (result.affectedRows === 0) {
            res.status(404).json({ error: 'To-do item not found or does not belong to user' });
            return;
        }
        res.json({ message: 'To-do item deleted successfully', id: todoId });
    });
});

app.get('/categories', isLoggedIn, (req, res) => {
    const userId = req.session.userId;
    const sql = 'SELECT * FROM categories WHERE userId = ? ORDER BY name ASC';
    db.query(sql, [userId], (err, results) => {
        if (err) {
            console.error('Error fetching categories:', err);
            res.status(500).json({ error: 'Failed to fetch categories' });
            return;
        }
        res.json(results);
    });
});

app.post('/categories', isLoggedIn, (req, res) => {
    const userId = req.session.userId;
    const categoryName = req.body.name;

    if (!categoryName) {
        return res.status(400).json({ error: 'Category name is required' });
    }

    const sql = 'INSERT INTO categories (name, userId) VALUES (?, ?)';
    db.query(sql, [categoryName, userId], (err, results) => {
        if (err) {
            console.error('Error creating category:', err);
            res.status(500).json({ error: 'Failed to create category', details: err.message });
            return;
        }
        res.status(201).json({ message: 'Category created successfully', categoryId: results.insertId });
    });
});

app.delete('/categories/:id', isLoggedIn, (req, res) => {
    const categoryId = req.params.id;
    const userId = req.session.userId;

    db.query('UPDATE todos SET categoryId = NULL WHERE categoryId = ? AND userId = ?', [categoryId, userId], (err) => {
        if (err) {
            console.error('Error updating todos for deleted category:', err);
            return res.status(500).json({ error: 'Failed to update todos for deleted category' });
        }
        const sql = 'DELETE FROM categories WHERE id = ? AND userId = ?';
        db.query(sql, [categoryId, userId], (err, result) => {
            if (err) {
                console.error('Error deleting category:', err);
                res.status(500).json({ error: 'Failed to delete category' });
                return;
            }
            if (result.affectedRows === 0) {
                res.status(404).json({ error: 'Category not found or does not belong to this user' });
                return;
            }
            res.json({ message: 'Category deleted successfully', id: categoryId });
        });
    });
});

app.get('/user', isLoggedIn, (req, res) => {
    const userId = req.session.userId;
    const sql = 'SELECT username FROM users WHERE id = ?';
    db.query(sql, [userId], (err, results) => {
        if (err) {
            console.error('Error fetching user data:', err);
            return res.status(500).json({ error: 'Failed to fetch user data' });
        }
        if (results.length === 0) {
            return res.status(404).json({ error: 'User not found' });
        }
        res.json({ username: results[0].username });
    });
});

app.get('/', (req, res) => {
res.sendFile(path.join(__dirname, 'static', 'html', '../html/index.html'));
});

app.get('/status.html', (req, res) => {
res.sendFile(path.join(__dirname, 'static', 'html', '../html/status.html'));
});

app.get('/categories.html', (req, res) => {
res.sendFile(path.join(__dirname, 'static', 'html', '../html/categories.html'));
});

app.get('/todo/:id', (req, res) => {
res.sendFile(path.join(__dirname, 'static', 'html', '../html/todo.html'));
});

app.get('/signup', (req, res) => {
res.sendFile(path.join(__dirname, 'static', 'html', '../html/signup.html'));
});

app.get('/login', (req, res) => {
res.sendFile(path.join(__dirname, 'static', 'html', '../html/login.html'));
});

app.get('/deleteAccount', (req, res) => {
res.sendFile(path.join(__dirname, 'static', 'html', '../html/deleteAccount.html'));
});


app.listen(port, () => {
console.log(`Server listening on port ${port}`);
});