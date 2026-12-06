# StudyFlow — Assignment Tracker

StudyFlow is a study planner built for DIT312 Assignment 06 and the Final Assignment.
It helps students organize assignments and track deadlines.

## Features

- Create, edit, and delete assignments
- Three-column board: To do, In progress, Completed
- Start, complete, and reopen assignments
- Search by assignment title or course
- Filter by course and deadline
- Overdue indicators and completion progress
- Persistent MySQL storage
- Responsive layout

## Technology

- Next.js 16 and React
- MySQL 8.4 with mysql2
- Docker and Docker Compose
- phpMyAdmin

## Requirements

- Git
- Docker Engine and Docker Compose V2
- Available ports 8084 and 8083

## Run with Docker Compose

### 1. Clone the repository

```bash
git clone https://github.com/MoeHanKyaw01/studyflow.git
cd studyflow
```

### 2. Create a .env file

Create `.env` in the project root with these settings:

```env
MYSQL_ROOT_PASSWORD=REPLACE_WITH_A_STRONG_ROOT_PASSWORD
MYSQL_DATABASE=6703711_studyflow
MYSQL_USER=u6703711
MYSQL_PASSWORD=REPLACE_WITH_A_DIFFERENT_STRONG_PASSWORD
```

Replace both password placeholders before starting.
Do not commit `.env` or `.env.local` to GitHub.

Keep the database name consistent with `mysql/init/01-schema.sql`.

### 3. Build and start

```bash
docker compose -p studyflow up --build
```

Alternatively, run in the background:

```bash
docker compose -p studyflow up --build -d
```

### 4. Open the application

- StudyFlow: http://localhost:8084
- phpMyAdmin: http://localhost:8083

For phpMyAdmin, log in using `MYSQL_USER` and `MYSQL_PASSWORD`
from your `.env` file.

When using VirtualBox, forward host port 8084 to guest port 8084
and host port 8083 to guest port 8083.

## Useful commands

Check container status:

```bash
docker compose -p studyflow ps
```

View logs:

```bash
docker compose -p studyflow logs --tail=100 web mysql
```

Stop the application:

```bash
docker compose -p studyflow down
```

MySQL data is stored in the named `mysql_data` volume.
Normal container restarts and `docker compose down` preserve it.
Do not use `docker compose down -v` unless you intend to delete the data.

The Compose project name is `studyflow`, so its database volume is
`studyflow_mysql_data`. Before switching an existing deployment to this project
name, check its Compose labels and volume name; do not replace or delete its data.

The SQL initialization script runs only when the database volume
is first created. It creates the table and sample assignments.
Existing CAMPP data is not automatically copied into Docker.

## Local development with CAMPP

Install dependencies:

```bash
npm ci
```

Create `.env.local`:

```env
DB_HOST=localhost
DB_PORT=3307
DB_USERNAME=root
DB_PASSWORD="YOUR_CAMPP_PASSWORD"
DB_DATABASE=6703711_studyflow
```

Start CAMPP and import `mysql/init/01-schema.sql`
into its MySQL server once.

Start Next.js:

```bash
npm run dev
```

Open http://localhost:3000.

## Security note

This is an educational, single-user demo without authentication.
Run it locally or on a trusted private network.
Do not expose it publicly without adding access controls.

## Final Assignment — Jenkins CI/CD လုပ်ဆောင်ရန်

### 1. VM ကို မပြောင်းလဲဘဲ အရင်စစ်ဆေးခြင်း

Mac Terminal မှ VM ထဲဝင်ပါ။ Password တောင်းလျှင် Terminal မှာသာ ရိုက်ပါ။

```bash
ssh -p 2222 u6703711@localhost
```

VM မှာ အောက်ပါ read-only commands များကို run ပါ။

```bash
sudo docker compose version
sudo docker ps -a --format 'table {{.Names}}\t{{.Ports}}\t{{.Status}}'
sudo ss -ltnp '( sport = :8083 or sport = :8084 )'
sudo -u jenkins -H sh -c 'id; git --version; curl --version; docker info >/dev/null; docker compose version'
```

`jenkins` user က Docker ကို သုံးနိုင်ရပါမယ်။ Jenkins agent သီးခြားရှိလျှင်
StudyFlow Docker daemon ရှိသော Ubuntu VM agent ပေါ်မှာသာ job ကို run ပါ။
Docker permission မရလျှင် ပထမဆုံး error ကို စစ်ပါ။ Jenkins service restart
လုပ်ခြင်းက အခြား job ကို ထိခိုက်နိုင်သောကြောင့် Course Catalog build မရှိသည့်
အချိန်ကို သတ်မှတ်ပြီးမှ ပြင်ပါ။

`studyflow-*` containers ရှိနေပြီးသားဆိုလျှင် ၎င်းတို့၏ project နဲ့ MySQL
volume ကို အရင်စစ်ပါ။ အောက်ပါ commands ကို ရှိသည့် container အတွက်သာ run ပါ။

```bash
sudo docker inspect --format '{{ index .Config.Labels "com.docker.compose.project" }}' studyflow-mysql
sudo docker inspect --format '{{range .Mounts}}{{if eq .Destination "/var/lib/mysql"}}{{.Name}}{{end}}{{end}}' studyflow-mysql
```

မျှော်မှန်းထားသည်မှာ `studyflow` နဲ့ `studyflow_mysql_data` ဖြစ်သည်။
မကိုက်လျှင် deployment မစတင်ဘဲ လက်ရှိ volume အသုံးပြုပုံကို အရင်ဆုံး စစ်ပါ။
Jenkinsfile က အခြား project ပိုင် `studyflow-*` container ကို အစားထိုးမည်မဟုတ်ပါ။
Port 8083/8084 ကို အခြား project သုံးနေပါက ထို project ကို မရပ်ပါနှင့်။

### 2. Credentials နဲ့ Jenkins job အသစ်

Jenkins ကို http://localhost:8090 မှ ဖွင့်ပါ။
`Manage Jenkins → Credentials` မှ အောက်ပါ **Secret text** IDs နှစ်ခု ရှိကြောင်း
စစ်ပါ။ ရှိပြီးသား value ကို ဖော်ပြရန် သို့မဟုတ် screenshot ရိုက်ရန် မလိုပါ။

- `studyflow-mysql-root-password`
- `studyflow-mysql-password`

MySQL volume ရှိပြီးသားဆိုလျှင် credentials သည် အဲဒီ database ၏ လက်ရှိ
password များနှင့် ကိုက်ရပါမယ်။ Environment ပြောင်းရုံဖြင့် initialized MySQL
password ပြောင်းသွားမည်မဟုတ်ပါ။ Volume မဖျက်ပါနှင့်။

`New Item` မှ job အသစ်ဖန်တီးပါ။ Course Catalog job ကို copy/edit မလုပ်ပါနှင့်။

| Setting | Value |
| --- | --- |
| Item name | `u6703711-studyflow` |
| Type | `Pipeline` |
| Definition | `Pipeline script from SCM` |
| SCM | `Git` |
| Repository URL | `https://github.com/MoeHanKyaw01/studyflow.git` |
| Credentials | Public repo ဆိုလျှင် `- none -` |
| Branch Specifier | `*/main` |
| Script Path | `Jenkinsfile` |

Push/deployment ခွင့်ပြုချက် မရသေးလျှင် job ကို `Disable this project`
အဖြစ် သိမ်းထားပြီး `Build Now` မနှိပ်ပါနှင့်။ Jenkinsfile က repository main
ပေါ် ရောက်ပြီး deployment ခွင့်ပြုချက် ရမှ job ကို Enable လုပ်ပါ။
ပထမတစ်ကြိမ် `Build Now` ဖြင့် pipeline ကို စတင်ရပါမယ်။ အဲဒီ run မှ
`pollSCM('* * * * *')` ကို register လုပ်ပြီး နောက်ပိုင်း main သို့ push
လုပ်ထားသော commit အသစ်များကို တစ်မိနစ်ခြား စစ်၍ build စတင်ပေးပါမယ်။
`Build periodically` မရွေးပါနှင့်။ Video မှာ automatic trigger ကိုပြရန်
source-code change push ပြီးနောက် `Build Now` ထပ်မနှိပ်ပါနှင့်။

### 3. Pipeline က လုပ်ဆောင်သည့်အရာ

`Checkout → Validate Docker Compose → Build web image → Deploy → Health check
→ Check containers` အစဉ်အတိုင်း လုပ်ဆောင်ပါမယ်။

- Project name ကို `studyflow` အဖြစ် အမြဲသတ်မှတ်သည်။
- Database/user ကို `6703711_studyflow` / `u6703711` ဟု သတ်မှတ်သည်။
- Password များကို Jenkins credentials မှ environment ထဲသို့သာ ထည့်သည်။
  `.env` ဖိုင်အသစ် မရေးပါ။ `config --quiet` သုံး၍ resolved passwords မဖော်ပြပါ။
- `docker compose up -d --no-build` ဖြင့် StudyFlow services သုံးခုကို တင်သည်။
  `down`, volume deletion, Docker prune, `--remove-orphans` မသုံးပါ။
- VM ပေါ် `http://127.0.0.1:8084/api/assignments` မှ HTTP success ရမှ
  ကျန်းမာကြောင်း သတ်မှတ်သည်။ ဒီ endpoint က MySQL query ပါ လုပ်သည်။
- Build တစ်ခုချင်းစီ အစဉ်လိုက် run သဖြင့် တပြိုင်နက် deployment မဖြစ်ပါ။

Local CAMPP အတွက် `.env.local` မှ user/port သည် Docker နှင့် မတူနိုင်ပါသည်။
Docker မှာ `DB_PORT=3306` နဲ့ `DB_USERNAME=u6703711` ကို Compose က ထည့်ပေးသည်။
`.dockerignore` က `.env*` ကို image build ထဲ မပါအောင် ဖယ်ထားသည်။

### 4. Video မရိုက်မီ baseline တင်ခြင်း

ပထမ setup commit နဲ့ ပထမ deployment ကို အရင်ပြီးစီးစေပါ။
Push/deploy ကို အသုံးပြုသူ အတည်ပြုပြီးမှ အောက်ပါ အဆင့်များကို လုပ်ပါ။

Mac project directory မှာ ပြောင်းလဲမည့်ဖိုင်များကို သီးခြားရွေး၍ review လုပ်ပါ။

```bash
git status --short
git diff -- docker-compose.yml README.md
git diff --no-index -- /dev/null Jenkinsfile
git add Jenkinsfile docker-compose.yml README.md
git diff --cached --check
git diff --cached --stat
git diff --cached --name-only
git commit -m "Add StudyFlow Jenkins CI/CD pipeline"
git push origin main
```

`git diff --no-index` က ဖိုင်ကွာခြားမှုရှိသောကြောင့် exit code 1 ပေးနိုင်သည်။
အဲဒါ ပုံမှန်ဖြစ်သည်။ Staged list မှာ `.env*` မပါကြောင်း စစ်ပါ။
Jenkins job ကို Enable လုပ်ပြီး ပထမ `Build Now` run အောင်မြင်သည်အထိ စောင့်ပါ။
http://localhost:8084 မှ app နဲ့ http://localhost:8083 မှ phpMyAdmin ကို စစ်ပါ။
VirtualBox forwarding တွင် Mac8084 → VM8084 နှင့် Mac8083 → VM8083 လိုအပ်သည်။

### 5. Final demonstration video အစဉ်

1. `Jenkinsfile` ကိုဖွင့်ပြီး stages, credentials IDs, project name,
   `pollSCM('* * * * *')` ကို ပြပါ။ Password values မပြပါနှင့်။
2. Browser မှ http://localhost:8084 ကိုဖွင့်၍ လက်ရှိ deployed app ကို ပြပါ။
3. Mac ပေါ် `app/page.js` မှ `Make room for your next win.` ကို
   `StudyFlow — Jenkins CI/CD is working!` ဟု ပြောင်းပြီး save လုပ်ပါ။
4. ခွင့်ပြုချက်ရပြီးနောက် Terminal မှ အောက်ပါ stage/commit/push ကို ပြပါ။

   ```bash
   git diff -- app/page.js
   git add app/page.js
   git diff --cached --check
   git diff --cached --name-only
   git commit -m "Update StudyFlow heading for CI/CD demonstration"
   git push origin main
   ```

5. Jenkins မှ `Started by an SCM change` နဲ့ build အသစ် စတင်လာသည်အထိ
   စောင့်ပါ။ Stages အားလုံးအောင်မြင်ကြောင်း၊ Console Output မှ pushed commit
   ကို checkout လုပ်ကြောင်း၊ health check success ဖြစ်ကြောင်း ပြပါ။
6. VM Terminal မှ StudyFlow checkout directory ထဲဝင်ပြီး containers ပြပါ။
   ဒီ checkout မှာ ကိုယ်တိုင်ထည့်ထားသော ignored `.env` ရှိပြီးသားဆိုလျှင်
   password values မဖော်ပြဘဲ အောက်ပါ command ကို သုံးပါ။

   ```bash
   sudo docker compose -p studyflow ps
   ```

   Jenkins workspace မှာ `.env` မရှိလျှင် အောက်ပါ **status စစ်ရန်သီးသန့်**
   placeholder values ကို သုံးနိုင်သည်။ Database ကို ချိတ်ဆက်ခြင်း၊ config
   ပြောင်းခြင်း မလုပ်ပါ။ ဒီ placeholders နဲ့ `up` မလုပ်ပါနှင့်။

   ```bash
   cd /var/lib/jenkins/workspace/u6703711-studyflow
   sudo MYSQL_ROOT_PASSWORD=status-only MYSQL_PASSWORD=status-only MYSQL_DATABASE=6703711_studyflow MYSQL_USER=u6703711 docker compose --env-file /dev/null -p studyflow -f docker-compose.yml ps
   ```

   Workspace path သည် job ရဲ့ Console Output တွင် ပြထားသော path အတိုင်း
   ဖြစ်ရပါမယ်။ `web` သည် `8084->3000`, `phpmyadmin` သည် `8083->80`,
   `mysql` သည် healthy ဖြစ်ကြောင်း ပြပါ။
7. Browser ကို refresh လုပ်ပြီး heading အသစ်ကို ပြပါ။ Mac dev server
   `localhost:3000` အစား deployed app `localhost:8084` ဖြစ်ကြောင်း ပြပါ။

Reference: [Jenkins Pipeline syntax](https://www.jenkins.io/doc/book/pipeline/syntax/),
[Docker Compose config](https://docs.docker.com/reference/cli/docker/compose/config/).

## Author

Moe Han Kyaw
