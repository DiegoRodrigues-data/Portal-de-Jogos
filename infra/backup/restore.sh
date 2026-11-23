#!/bin/sh
# Restaura um backup: ./restore.sh /backups/lumi-AAAAMMDDTHHMMSSZ.sql.gz
# ATENÇÃO: apaga e recria o banco "lumi". Pare o serviço "api" antes.
set -eu
f="$1"
psql -d postgres -c 'DROP DATABASE IF EXISTS lumi;' -c 'CREATE DATABASE lumi;'
gunzip -c "$f" | psql -d lumi
echo "restaurado de $f"
