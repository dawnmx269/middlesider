#!/bin/bash

echo "Node.js 설치 스크립트를 시작합니다..."

# 1. Xcode Command Line Tools 확인
if ! xcode-select -p &> /dev/null; then
    echo "⚠️  Xcode Command Line Tools가 필요합니다."
    echo "다음 명령어를 실행하세요: xcode-select --install"
    echo "설치 팝업에서 '설치'를 클릭하고 완료될 때까지 기다리세요."
    exit 1
fi

# 2. Node.js 다운로드 및 설치 (fnm 사용 - 더 빠름)
if ! command -v fnm &> /dev/null; then
    echo "📦 fnm (Fast Node Manager) 설치 중..."
    curl -fsSL https://fnm.vercel.app/install | bash
    
    # fnm을 현재 쉘에서 사용 가능하도록 설정
    export PATH="$HOME/.local/share/fnm:$PATH"
    eval "$(fnm env --use-on-cd)"
fi

# 3. Node.js LTS 버전 설치
echo "📦 Node.js LTS 버전 설치 중..."
fnm install --lts
fnm use --lts
fnm default $(fnm list | grep -E 'lts|default' | head -1 | awk '{print $2}')

# 4. 설치 확인
echo ""
echo "✅ 설치 완료!"
echo "Node.js 버전: $(node --version)"
echo "npm 버전: $(npm --version)"

# 5. 프로젝트 의존성 설치
echo ""
echo "📦 프로젝트 의존성 설치 중..."
npm install

echo ""
echo "🎉 모든 설치가 완료되었습니다!"
echo "다음 명령어로 개발 서버를 실행하세요:"
echo "  npm run dev"


