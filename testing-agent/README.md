# AI Testing Agent

An intelligent automated testing system that discovers bugs and documents them with precise details using AI-powered analysis. This tool reduces manual testing costs by providing specific, actionable bug reports with AI-driven prioritization and fix recommendations.

## Features

### 🤖 AI-Powered Bug Discovery
- **Automated Navigation**: Systematically explores all major user flows
- **Security Testing**: Tests for SQL injection, XSS, and other vulnerabilities
- **Form Validation**: Comprehensive input validation testing
- **API Edge Cases**: Rate limiting, error handling, and security testing
- **Responsive Design**: Mobile and tablet compatibility verification

### 🧠 Intelligent Analysis
- **AI Bug Analysis**: Claude AI analyzes each bug for root cause and impact
- **Priority Scoring**: Automatic priority calculation based on severity and type
- **Fix Recommendations**: Specific guidance on how to resolve each issue
- **Reproducibility Testing**: Automatic verification of bug reproducibility

### 📊 Comprehensive Reporting
- **Visual Documentation**: Screenshots for every bug discovered
- **Structured Reports**: JSON and human-readable markdown reports
- **Executive Summaries**: High-level overview for management
- **Actionable Insights**: Specific next steps and recommendations

## Quick Start

### 1. Install Dependencies
```bash
cd testing-agent
npm install
npx playwright install
```

### 2. Set Environment Variables
```bash
# Required for AI analysis
export ANTHROPIC_API_KEY="your-anthropic-api-key"
```

### 3. Run Basic Test
```bash
# Test your local development server
node run-tests.js --url http://localhost:5000

# Test production site
node run-tests.js --url https://your-production-site.com --headless true
```

## Usage Examples

### Security-Focused Testing
```bash
node run-tests.js --scenarios user_authentication,api_edge_cases
```

### UI/UX Testing
```bash
node run-tests.js --scenarios tournament_creation,tournament_editing,responsive_design
```

### Payment System Testing
```bash
node run-tests.js --scenarios payment_flows
```

### Full Comprehensive Test
```bash
node run-tests.js --headless false
```

## Admin Dashboard

The AI testing system includes a comprehensive web-based admin dashboard for viewing and managing test reports.

### Starting the Admin Dashboard
```bash
# Start the admin server
npm run admin

# Or directly
node admin-server.js
```

The dashboard will be available at: `http://localhost:3001`

### Dashboard Features

#### Overview Statistics
- Total reports and bugs discovered
- Severity distribution (Critical, High, Medium, Low)
- Average bugs per testing session
- Trend analysis over time

#### Interactive Charts
- Bug severity distribution (doughnut chart)
- Testing trends over time (line chart)
- Visual representation of bug patterns

#### Report Management
- **All Reports**: Browse chronological list of all testing sessions
- **Critical Issues**: View only critical and high-priority bugs requiring immediate attention
- **Search & Filter**: Advanced search by keywords, severity, bug type

#### Data Export
- Export filtered bug data to CSV format
- Suitable for management reporting and issue tracking

#### Bug Details
Each bug entry displays:
- Description and severity level
- Location in application
- AI-generated fix recommendations
- Screenshots (when available)
- Priority scoring and reproducibility metrics

### Admin API Endpoints

The admin backend provides REST API endpoints:

```bash
GET /api/dashboard        # Complete dashboard overview
GET /api/reports         # List all testing reports
GET /api/reports/:id     # Get specific report details
GET /api/statistics      # Testing statistics and metrics
GET /api/bugs/search     # Search bugs with filters
POST /api/reports/export # Export data to CSV
GET /screenshots/:file   # Serve screenshot images
```

### Integration with CI/CD

The admin dashboard can be integrated into your development workflow:

1. **Automated Testing**: Run tests on deployment
2. **Report Generation**: Automatic report creation
3. **Management Dashboard**: Track testing metrics over time
4. **Issue Tracking**: Export critical bugs to ticketing systems

## Test Scenarios

| Scenario | Description | What It Tests |
|----------|-------------|---------------|
| `user_authentication` | Login/logout security | SQL injection, authentication bypass, error messages |
| `tournament_creation` | Tournament creation workflow | Form validation, data persistence, error handling |
| `tournament_editing` | Tournament modification | Update functionality, payment method handling |
| `cast_submission` | Fishing cast submission | File upload validation, form processing |
| `payment_flows` | Payment processing | Bass Coins, PayPal integration, validation |
| `creek_management` | Creek data handling | Search functionality, data display |
| `responsive_design` | Mobile compatibility | Layout issues, element overlap, horizontal scroll |
| `api_edge_cases` | API security and limits | Rate limiting, error responses, invalid endpoints |

## Configuration

### Command Line Options

```bash
node run-tests.js [options]

Options:
  --url <url>           Base URL to test (default: http://localhost:5000)
  --headless <bool>     Run browser in headless mode (default: true)
  --scenarios <list>    Comma-separated list of scenarios to test
  --help               Show help message
```

### Environment Variables

```bash
ANTHROPIC_API_KEY=your-key-here  # Required for AI analysis
```

## Output Files

### Screenshots
- Location: `testing-agent/screenshots/`
- Format: `bug-YYYY-MM-DDTHH-mm-ss-sssZ.png`
- Purpose: Visual documentation of each bug

### Reports
- Location: `testing-agent/reports/`
- JSON Report: `test-report-[timestamp].json` (machine-readable)
- Human Report: `human-report-YYYY-MM-DD.md` (executive summary)

## Report Structure

### JSON Report
```json
{
  "sessionInfo": {
    "startTime": "2024-01-01T00:00:00.000Z",
    "endTime": "2024-01-01T00:05:00.000Z",
    "duration": 300000,
    "totalBugs": 12
  },
  "bugSummary": {
    "critical": 1,
    "high": 3,
    "medium": 5,
    "low": 3
  },
  "detailedBugs": [...],
  "recommendations": [...]
}
```

### Bug Object Structure
```json
{
  "id": "bug-1704067200000",
  "type": "sql_injection_vulnerability",
  "description": "SQL injection successful with payload: ' OR '1'='1",
  "severity": "critical",
  "location": "/login",
  "screenshot": "screenshots/bug-2024-01-01T00-00-00-000Z.png",
  "aiAnalysis": {
    "rootCause": "Lack of input sanitization",
    "impact": "Complete database compromise possible",
    "recommendedFix": "Implement parameterized queries",
    "testingStrategy": "Add automated security tests"
  },
  "priority": 100,
  "reproducibilityScore": 0.9
}
```

## Integration with Development Workflow

### 1. Pre-Deployment Testing
```bash
# Run before each deployment
npm run test:security
npm run test:ui
```

### 2. Continuous Integration
```yaml
# .github/workflows/ai-testing.yml
name: AI Testing
on: [push, pull_request]
jobs:
  ai-test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      - name: Setup Node.js
        uses: actions/setup-node@v2
        with:
          node-version: '18'
      - name: Install dependencies
        run: |
          cd testing-agent
          npm install
          npx playwright install
      - name: Run AI tests
        env:
          ANTHROPIC_API_KEY: ${{ secrets.ANTHROPIC_API_KEY }}
        run: cd testing-agent && npm run test:headless
```

### 3. Scheduled Testing
```bash
# Add to crontab for daily testing
0 2 * * * cd /path/to/testing-agent && node run-tests.js --url https://production-site.com
```

## Cost Optimization

This AI testing system reduces costs by:

1. **Precise Bug Documentation**: Eliminates vague bug reports that require clarification
2. **Automated Prioritization**: AI determines which issues need immediate attention
3. **Fix Guidance**: Specific recommendations reduce debugging time
4. **Comprehensive Coverage**: Tests scenarios human testers might miss
5. **Reproducible Results**: Consistent testing methodology across runs

## Best Practices

### 1. Regular Testing Schedule
- Run security tests weekly
- Run full tests before major releases
- Run UI tests after design changes

### 2. Interpreting Results
- **Critical/High**: Address immediately before deployment
- **Medium**: Include in next sprint planning
- **Low**: Address during maintenance cycles

### 3. False Positives
- Review AI analysis for context
- Check reproducibility scores
- Validate findings manually when needed

### 4. Performance Considerations
- Use headless mode for faster execution
- Limit scenarios for quick checks
- Run full tests during off-peak hours

## Troubleshooting

### Common Issues

**Browser Installation**
```bash
npx playwright install
```

**Permission Errors**
```bash
chmod +x run-tests.js
```

**API Key Issues**
```bash
# Verify API key is set
echo $ANTHROPIC_API_KEY
```

**Network Timeouts**
- Increase timeout values in the code
- Check target server availability
- Verify firewall settings

## Advanced Configuration

### Custom Test Scenarios
Extend the testing system by adding new scenarios to `ai-testing-system.js`:

```javascript
async testCustomScenario() {
  console.log('🔧 Testing custom functionality...');
  
  // Your custom test logic here
  await this.page.goto(`${this.baseUrl}/your-page`);
  
  // Document bugs using this.documentBug()
}
```

### Custom Bug Types
Add new bug categories to improve classification:

```javascript
const typeWeights = {
  your_custom_bug_type: 80,
  another_bug_type: 60
};
```

## Support and Contributing

This AI testing system is designed to be:
- **Extensible**: Easy to add new test scenarios
- **Configurable**: Adaptable to different applications
- **Maintainable**: Clear code structure and documentation

For issues or feature requests, review the code in `ai-testing-system.js` and `run-tests.js`.

## License

This testing system is provided as-is for internal use and development optimization.