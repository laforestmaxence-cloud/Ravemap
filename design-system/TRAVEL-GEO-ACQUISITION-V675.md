# Acquisition géographique V67.5 — préparation hors production

Sources à figer avant téléchargement, consultées le 2 décembre 2026 :
- INSEE COG 2026 : https://www.insee.fr/fr/information/2560452 ; fiche Licence Ouverte https://www.data.gouv.fr/datasets/code-officiel-geographique-1 . Conserver les codes comme chaînes, distinguer COM des communes déléguées et associées.
- IGN ADMIN EXPRESS COG : https://geoservices.ign.fr/adminexpress . Choisir un millésime cohérent, vérifier la licence exacte et les métadonnées de la livraison avant usage. Reprojeter en WGS84 et produire un point représentatif intérieur, pas un centroïde supposé intérieur.
- Timezone Boundary Builder : https://github.com/evansiroky/timezone-boundary-builder/releases ; licence des données https://github.com/evansiroky/timezone-boundary-builder/blob/master/DATA_LICENSE (ODbL 1.0, données dérivées OSM). Fixer le tag et le fichier précis ; le projet n'est pas une autorité officielle sur les frontières.
- IANA tzdb : https://www.iana.org/time-zones ; règles temporelles et identifiants, distincts des polygones.

Procédure locale : conserver les archives originales en dehors du dépôt, relever URL, date, millésime, licence, taille et SHA256 ; vérifier le checksum éditeur lorsqu'il existe ; extraire dans un dossier isolé ; consigner les versions des convertisseurs et les empreintes des exports ; refuser les doublons, incohérences, fuseaux inconnus et géométries invalides. Enregistrer un rapport des exclusions et ne pas fabriquer de correspondances. Aucune archive réelle acquise dans V67.5.

Redistribution : conserver attribution, millésimes et notices des sources sous Licence Ouverte. ODbL : attribution et partage à l'identique des bases dérivées utilisées publiquement, avec mise à disposition dans les conditions des articles 4.4 et 4.6 (https://opendatacommons.org/licenses/odbl/1-0/). Isoler les données ODbL et qualifier juridiquement le référentiel joint avant diffusion ; séparation technique seule ne garantit pas la conformité. Ne pas redistribuer le jeu dérivé avant cette validation. Les données de tests sont synthétiques.

Dépendances locales : Node 22.16.0, Python 3 et Shapely 2.1.2/GEOS. Aucun achat ni installation effectuée. Prévoir un environnement reproductible avec versions et licences des dépendances figées avant exécution CI. Les recouvrements attendus documentés par TBB doivent être étudiés, jamais ignorés automatiquement ; le validateur actuel refuse toute intersection intérieure.
