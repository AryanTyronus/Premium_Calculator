import webbrowser
from threading import Timer
from flask import Flask, render_template

app = Flask(__name__)

@app.route('/')
def index():
    return render_template('index.html')

def open_browser():
    webbrowser.open('http://127.0.0.1:5050')

if __name__ == '__main__':
    Timer(1, open_browser).start()
    app.run(port=5050, debug=False)
