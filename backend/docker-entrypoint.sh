#!/bin/sh
set -eu
if [ "${DB_PASSWORD:-}" = "CHANGE_ME_DATABASE_LONG_RANDOM" ] || [ "${APP_SECRET:-}" = "CHANGE_ME_APPLICATION_LONG_RANDOM" ]; then
  echo "Remplacer les secrets DB_PASSWORD et APP_SECRET dans .env." >&2; exit 1
fi
if [ "${ADMIN_PASSWORD:-}" = "CHANGE_ME_ADMIN_LONG_RANDOM" ] && [ -z "${ADMIN_PASSWORD_HASH:-}" ]; then
  echo "Configurer ADMIN_PASSWORD dans .env avant le démarrage." >&2; exit 1
fi
if [ -z "${ADMIN_PASSWORD_HASH:-}" ] && [ "${#ADMIN_PASSWORD}" -lt 14 ]; then
  echo "ADMIN_PASSWORD doit comporter au moins 14 caractères." >&2; exit 1
fi
mkdir -p "${UPLOAD_DIR:-/var/www/html/var/uploads}" var/cache var/log
chown -R www-data:www-data var
su -s /bin/sh www-data -c 'php bin/console app:setup --no-interaction'
exec docker-php-entrypoint "$@"
