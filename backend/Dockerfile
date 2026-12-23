FROM php:8.3-apache
RUN apt-get update && apt-get install -y --no-install-recommends libpq-dev libonig-dev unzip git && docker-php-ext-install pdo_pgsql mbstring && a2enmod rewrite headers && rm -rf /var/lib/apt/lists/*
COPY --from=composer:2 /usr/bin/composer /usr/bin/composer
WORKDIR /var/www/html
COPY . .
RUN COMPOSER_ALLOW_SUPERUSER=1 composer install --no-dev --no-interaction --prefer-dist --optimize-autoloader && mkdir -p var/cache var/log var/uploads && chown -R www-data:www-data var
COPY apache.conf /etc/apache2/sites-available/000-default.conf
COPY uploads.ini /usr/local/etc/php/conf.d/uploads.ini
RUN chmod +x docker-entrypoint.sh
EXPOSE 80
ENTRYPOINT ["./docker-entrypoint.sh"]
CMD ["apache2-foreground"]
