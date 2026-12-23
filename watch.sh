
cd "$(dirname "$0")"

echo "Surveillance du portfolio..."

inotifywait -m -r \
    -e close_write,create,delete,moved_to,moved_from \
    --exclude '(^|/)(\.git|\.venv|output|node_modules)(/|$)' \
    --format '%w%f' . |

while IFS= read -r fichier
do
    case "$fichier" in
        ./index.html|./style.css|./app.js|./assets/*)

            echo "Modification détectée : $fichier"

            # Attendre la fin des modifications
            while IFS= read -r -t 3 autre_fichier
            do
                :
            done

            ./deploy.sh || echo "Échec du déploiement"

            ;;
    esac
done
