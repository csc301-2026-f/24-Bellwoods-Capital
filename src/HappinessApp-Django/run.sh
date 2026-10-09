#!/bin/sh
echo 'here is some text :c'
# python manage.py test survey/tests
# python manage.py makemigrations
python manage.py migrate
# python manage.py test -v 2
python manage.py runserver 0.0.0.0:8000
