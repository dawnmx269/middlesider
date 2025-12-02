#!/bin/bash

# Node.js PATH 설정
export PATH="$HOME/.local/nodejs/bin:$PATH"

# 프로젝트 디렉토리로 이동
cd "/Users/saebyeoghaneul/Library/Mobile Documents/com~apple~CloudDocs/middlesider"

echo "🚀 개발 서버를 시작합니다..."
echo ""
echo "Node.js 버전: $(node --version)"
echo "npm 버전: $(npm --version)"
echo ""
echo "서버가 시작되면 브라우저에서 다음 주소로 접속하세요:"
echo "  http://localhost:5173"
echo ""
echo "서버를 중지하려면 Ctrl+C를 누르세요."
echo ""

# 개발 서버 실행
npm run dev

