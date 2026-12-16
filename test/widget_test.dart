import 'package:flutter_test/flutter_test.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:playit_mobile/main.dart';

void main() {
  testWidgets('shows the PLAYit destinations and switches tabs',
      (tester) async {
    SharedPreferences.setMockInitialValues({});
    await tester.pumpWidget(const PlayitMobileApp());

    expect(find.text('PLAYit'), findsOneWidget);
    expect(find.text('Videos'), findsAtLeastNWidgets(1));
    expect(find.text('Music'), findsAtLeastNWidgets(1));
    expect(find.text('Connect'), findsAtLeastNWidgets(1));
    expect(find.text('Convert'), findsAtLeastNWidgets(1));
    expect(find.text('Settings'), findsAtLeastNWidgets(1));

    await tester.tap(find.text('Connect').last);
    await tester.pump(const Duration(milliseconds: 100));

    expect(find.text('Connect to PLAYit Desktop'), findsOneWidget);
    expect(find.text('Scan desktop QR code'), findsOneWidget);
    expect(find.text('Enter pairing code'), findsOneWidget);
  });
}
