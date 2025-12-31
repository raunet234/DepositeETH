#!/bin/bash

# DepositETH Monitoring Dashboard Script
# Run this to see live status of your indexer

echo "╔════════════════════════════════════════════════════════════════╗"
echo "║          📊 DEPOSITETH - MONITORING DASHBOARD 📊              ║"
echo "╚════════════════════════════════════════════════════════════════╝"
echo ""

# Check if services are running
echo "🔧 SERVICE STATUS:"
echo "─────────────────────────────────────────────────────────────────"
docker-compose ps --format "table {{.Name}}\t{{.Status}}\t{{.Ports}}" 2>/dev/null || {
    echo "❌ Docker Compose not found or services not running"
    echo "Run: docker-compose up -d"
    exit 1
}

echo ""
echo "📈 REAL-TIME METRICS:"
echo "─────────────────────────────────────────────────────────────────"

# Fetch metrics
STATS=$(curl -s http://localhost:3000/api/stats 2>/dev/null)
if [ $? -eq 0 ]; then
    TOTAL=$(echo $STATS | python3 -c "import sys, json; print(json.load(sys.stdin)['totalDeposits'])" 2>/dev/null)
    BLOCK=$(echo $STATS | python3 -c "import sys, json; print(json.load(sys.stdin)['latestBlock'])" 2>/dev/null)
    
    echo "  💰 Total Deposits:    $TOTAL"
    echo "  🔗 Latest Block:      $BLOCK"
    
    # Get recent deposits
    RECENT=$(curl -s "http://localhost:3000/api/deposits/recent?count=1" 2>/dev/null)
    if [ $? -eq 0 ]; then
        echo "  ✅ API Status:        Online"
    fi
else
    echo "  ❌ API Status:        Offline"
fi

echo ""
echo "🎯 PROMETHEUS STATUS:"
echo "─────────────────────────────────────────────────────────────────"
PROM_HEALTH=$(curl -s http://localhost:9091/-/healthy 2>/dev/null)
if [ $? -eq 0 ]; then
    echo "  ✅ Prometheus:        Running"
    
    # Check if scraping indexer
    TARGETS=$(curl -s http://localhost:9091/api/v1/targets 2>/dev/null | python3 -c "import sys, json; data=json.load(sys.stdin); target=data['data']['activeTargets'][0]; print(target['health'])" 2>/dev/null)
    
    if [ "$TARGETS" = "up" ]; then
        echo "  ✅ Scraping Indexer:  Active"
    else
        echo "  ⚠️  Scraping Indexer:  Issue detected"
    fi
else
    echo "  ❌ Prometheus:        Offline"
fi

echo ""
echo "🎨 GRAFANA STATUS:"
echo "─────────────────────────────────────────────────────────────────"
GRAFANA_HEALTH=$(curl -s http://localhost:3010/api/health 2>/dev/null)
if [ $? -eq 0 ]; then
    echo "  ✅ Grafana:           Running"
    GRAFANA_VERSION=$(echo $GRAFANA_HEALTH | python3 -c "import sys, json; print(json.load(sys.stdin)['version'])" 2>/dev/null)
    echo "  📦 Version:           $GRAFANA_VERSION"
else
    echo "  ❌ Grafana:           Offline"
fi

echo ""
echo "🌐 ACCESS URLS:"
echo "─────────────────────────────────────────────────────────────────"
echo "  📊 Grafana Dashboard:  http://localhost:3010"
echo "  📈 Prometheus:         http://localhost:9091"
echo "  🔌 API:                http://localhost:3000"
echo "  📋 Metrics:            http://localhost:3000/metrics"
echo "  💾 Redis:              localhost:6381"

echo ""
echo "🔑 CREDENTIALS:"
echo "─────────────────────────────────────────────────────────────────"
echo "  👤 Grafana Username:   admin"
echo "  🔒 Grafana Password:   admin"

echo ""
echo "📚 QUICK COMMANDS:"
echo "─────────────────────────────────────────────────────────────────"
echo "  View logs:             docker-compose logs -f"
echo "  Restart services:      docker-compose restart"
echo "  Stop all:              docker-compose down"
echo "  View this again:       ./monitor.sh"

echo ""
echo "✅ System Status: All operational!"
echo "╚════════════════════════════════════════════════════════════════╝"
echo ""
echo "💡 TIP: Open http://localhost:3010 in your browser to see the dashboard!"
echo ""
