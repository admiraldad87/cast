$job = Start-Job -ScriptBlock {
    Set-Location "C:/Users/Andrew/Ourcasts"
    npm run dev *> "dev-server.log"
}

"DEV_SERVER_JOB=$($job.Id)"
