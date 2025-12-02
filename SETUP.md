# 프로젝트 실행을 위한 설치 가이드

## 1단계: Xcode Command Line Tools 설치 (필수)

터미널에서 다음 명령어를 실행하세요:

```bash
xcode-select --install
```

팝업이 뜨면 **"설치"** 버튼을 클릭하고 완료될 때까지 기다리세요 (5-10분 소요).

## 2단계: Node.js 설치

설치 스크립트를 실행하세요:

```bash
cd "/Users/saebyeoghaneul/Library/Mobile Documents/com~apple~CloudDocs/middlesider"
chmod +x install_node.sh
./install_node.sh
```

## 또는 수동 설치 방법:

### 방법 1: Homebrew 사용 (추천)

```bash
# Homebrew 설치 (이미 설치되어 있다면 생략)
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"

# Node.js 설치
brew install node
```

### 방법 2: 공식 웹사이트에서 다운로드

1. https://nodejs.org/ 접속
2. **LTS 버전** 다운로드 (Recommended 버전)
3. 다운로드한 `.pkg` 파일 실행하여 설치

## 3단계: 프로젝트 실행

설치가 완료되면:

```bash
cd "/Users/saebyeoghaneul/Library/Mobile Documents/com~apple~CloudDocs/middlesider"
npm install
npm run dev
```

## 문제 해결

- **"command not found: npm"** 오류: Node.js가 설치되지 않았거나 PATH에 추가되지 않았습니다.
- **"permission denied"** 오류: `sudo` 권한이 필요할 수 있습니다.
- 새 터미널을 열어서 다시 시도해보세요.


