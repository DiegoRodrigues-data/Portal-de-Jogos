#!/bin/sh
# Restaura um backup: ./restore.sh /backups/guara-AAAAMMDDTHHMMSSZ.sql.gz
# ATENÇÃO: apaga e recria o banco "guara". Pare o serviço "api" antes.
set -eu
f="$1"
psql -d postgres -c 'DROP DATABASE IF EXISTS guara;' -c 'CREATE DATABASE guara;'
gunzip -c "$f" | psql -d guara
echo "restaurado de $f"
