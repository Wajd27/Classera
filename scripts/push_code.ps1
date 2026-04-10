# Push code to GitHub
Write-Host "Checking git status..."
git status

Write-Host "`nAdding all files..."
git add .

Write-Host "`nCommitting changes..."
git commit -m "Push Classera platform to GitHub"

Write-Host "`nPushing to GitHub..."
git push -u origin main

Write-Host "`nDone!"
