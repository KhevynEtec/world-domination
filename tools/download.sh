#!/bin/sh
# Baixa as fontes para raw/ (não versionada). Todas são públicas; ver docs/DATA_SOURCES.md
set -e
mkdir -p raw && cd raw
NE=https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson
curl -fLO $NE/ne_50m_admin_0_countries.geojson
curl -fLO $NE/ne_50m_admin_1_states_provinces.geojson
# só o contorno de Murmansk, para separar a Carélia (erro da base 1:50 mi)
curl -fL -o ne_10m_admin1.geojson $NE/ne_10m_admin_1_states_provinces.geojson
node -e "const fs=require('fs'),d=JSON.parse(fs.readFileSync('ne_10m_admin1.geojson'));d.features=d.features.filter(f=>f.properties.iso_3166_2==='RU-MUR');fs.writeFileSync('ne_10m_murmansk.geojson',JSON.stringify(d))" 
mkdir -p adm1 && node --input-type=module -e "import fs from 'node:fs';const {FINE}=await import(process.cwd()+'/../tools/curated.mjs'),d=JSON.parse(fs.readFileSync('ne_10m_admin1.geojson'));d.features=d.features.filter(f=>FINE[f.properties.adm0_a3]).map(({properties:p,geometry})=>({type:'Feature',properties:{adm0_a3:p.adm0_a3,iso_3166_2:p.iso_3166_2,name_pt:p.name_pt??p.name,region:p.region},geometry}));fs.writeFileSync('adm1/uso.geojson',JSON.stringify(d))" && rm ne_10m_admin1.geojson
curl -fLO $NE/ne_10m_populated_places.geojson
curl -fLO https://raw.githubusercontent.com/datasets/gdp/main/data/gdp.csv
curl -fLO https://raw.githubusercontent.com/datasets/population/main/data/population.csv
curl -fL -o ne2.zip https://naciscdn.org/naturalearth/50m/raster/NE2_50M_SR_W.zip
unzip -oj ne2.zip '*.tif'
