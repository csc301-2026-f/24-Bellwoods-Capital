#!/bin/sh
echo 'here is some text :c'

python manage.py migrate

# 8000 default, $PORT is set on heroku
PORT=${PORT:-8000}
python manage.py runserver 0.0.0.0:$PORT
