#!/bin/sh
# Baixa as fontes para raw/ (não versionada). Todas são públicas; ver docs/DATA_SOURCES.md
set -e
mkdir -p raw && cd raw
NE=https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson
curl -fLO $NE/ne_50m_admin_0_countries.geojson
curl -fLO $NE/ne_10m_populated_places.geojson
curl -fLO https://raw.githubusercontent.com/datasets/gdp/main/data/gdp.csv
curl -fLO https://raw.githubusercontent.com/datasets/population/main/data/population.csv
curl -fL -o ne2.zip https://naciscdn.org/naturalearth/50m/raster/NE2_50M_SR_W.zip
unzip -oj ne2.zip '*.tif'
