/* global output */
// Maestro GraalJS runtime script — generates fresh test data per flow execution
var stamp = Date.now().toString(36).slice(-6);
output.email = 'maestro.e2e.' + stamp + '@example.com';
output.password = 'Maestro#' + stamp + '9';
output.formText = 'Maestro E2E ' + stamp;
