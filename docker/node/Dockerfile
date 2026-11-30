FROM node:24.21.0-trixie-slim

ARG HOST_UID=1000
ARG HOST_GID=1000

# Align the image's `node` user with your host user so node_modules/ and
# build output in the bind-mounted frontend/ are owned by you.
RUN groupmod --non-unique --gid "${HOST_GID}" node \
    && usermod --non-unique --uid "${HOST_UID}" --gid "${HOST_GID}" node \
    && mkdir -p /var/www/frontend \
    && chown -R node:node /var/www/frontend /home/node

USER node
WORKDIR /var/www/frontend
