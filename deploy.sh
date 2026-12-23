

set -e

cd "$(dirname "$0")"

echo "=== GENERATION DU PLAYBOOK ==="

python3 generate.py

ansible-playbook -i inventory.ini \
    output/playbook.yml --syntax-check

echo "=== MISE A JOUR GITHUB ==="

git add -A -- index.html style.css app.js assets/

if ! git diff --cached --quiet -- index.html style.css app.js assets/; then

    git commit --only -m "Mise à jour du portfolio $(date '+%Y-%m-%d %H:%M:%S')" \
        -- index.html style.css app.js assets/

fi

git push origin main

echo "=== DEPLOIEMENT ANSIBLE ==="

ansible-playbook -i inventory.ini \
    output/playbook.yml "$@"

echo "=== DEPLOIEMENT TERMINE ==="
