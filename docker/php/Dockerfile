FROM composer:2.10.3 AS composer

FROM php:8.4.28-fpm-trixie

ARG HOST_UID=1000
ARG HOST_GID=1000

# Extensions Laravel and KiraSettle need:
#   pdo_mysql - MySQL driver      bcmath - exact decimal maths for money
#   intl      - number/currency formatting      zip - composer archives
#   pcntl     - queue workers / signals (later milestones)
RUN apt-get update \
    && apt-get install -y --no-install-recommends git unzip libicu-dev libzip-dev \
    && docker-php-ext-install -j"$(nproc)" pdo_mysql intl bcmath zip pcntl \
    && rm -rf /var/lib/apt/lists/* \
    && cp "$PHP_INI_DIR/php.ini-development" "$PHP_INI_DIR/php.ini"

COPY --from=composer /usr/bin/composer /usr/local/bin/composer

# Run as a user with the same UID/GID as you on the host, so files the
# container creates (vendor/, logs, generated classes) are owned by you, not root.
RUN groupadd --non-unique --gid "${HOST_GID}" kirasettle \
    && useradd --non-unique --uid "${HOST_UID}" --gid "${HOST_GID}" --create-home --shell /bin/bash kirasettle \
    && mkdir -p /var/www/backend \
    && chown -R kirasettle:kirasettle /var/www

USER kirasettle
WORKDIR /var/www/backend
