#!/bin/bash
# Runs once, the first time the MySQL volume is created.
# The image has already created MYSQL_DATABASE (central DB) and MYSQL_USER.
#
# Here we add:
#   - kirasettle_testing : database used by Pest feature tests
#   - tenant\_%          : permission to create/drop tenant databases (Milestone 3)
# The app user never gets global privileges, and is never root.
set -euo pipefail

mysql --user=root --password="${MYSQL_ROOT_PASSWORD}" <<SQL
CREATE DATABASE IF NOT EXISTS kirasettle_testing CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
GRANT ALL PRIVILEGES ON kirasettle_testing.* TO '${MYSQL_USER}'@'%';
GRANT ALL PRIVILEGES ON \`tenant\\_%\`.* TO '${MYSQL_USER}'@'%';
FLUSH PRIVILEGES;
SQL
