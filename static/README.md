# 1. Make Sure Node.js Is Installed
Before you start, make sure Node.js is installed on your computer. 

# 2. Connect to the Database
To connect to the MySQL database, you need to set up an SSH tunnel. Open your terminal and run this command:
- ssh -L 3306:cse-mysql-classes-01.cse.umn.edu:3306 saira008@login06.cselabs.umn.edu
Keep this terminal window open the whole time you’re using the website. This connects your local port 3306 to the remote database server so your app can access it.

# 3. Install Project Dependencies
In a new terminal window, go to your project folder and run:
- npm install
This installs everything the project needs, like express, pug, mysql, body-parser, express-session, and bcrypt.

# 4. Start the Server
Once everything’s installed, start the server by running:
- node server.js


# 5. Open browser
Once you start the server, open your browser and head to 
- http://localhost:3000
This is where you’ll find your to-do list app!




# My SQL LOGIN CREDENTIALS
    host: 'localhost',
    user: "C4131S25S01U37",
    password: "ILOVECODINGANDMLS",
    database: "C4131S25S01U37",
    port: 3306


# example login and password I used when testing my project
    username: shivani
    passward: sai 

this has some example tasks and shows the functionality of the project







# NOTES 
- External libaries used
icon.library
Used to display icons for UI elements to improve visual clarity and user experience.

Sortable.js
Used to implement drag-and-drop functionality on the category/status page. This allows users to easily update by moving them between statuses or categories.