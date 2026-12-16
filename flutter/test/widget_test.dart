import 'package:flutter_test/flutter_test.dart';
import 'package:playit_mobile/main.dart';

void main() {
  testWidgets('shows the PLAYit destinations and switches tabs',
      (tester) async {
    await tester.pumpWidget(const PlayitMobileApp());

    expect(find.text('PLAYit'), findsOneWidget);
    expect(find.text('Videos'), findsOneWidget);
    expect(find.text('Music'), findsOneWidget);
    expect(find.text('Connect'), findsOneWidget);
    expect(find.text('Convert'), findsOneWidget);
    expect(find.text('Settings'), findsOneWidget);

    await tester.tap(find.text('Connect').last);
    await tester.pumpAndSettle();

    expect(find.text('A better way to play'), findsOneWidget);
    expect(find.text('Connect to PC'), findsNothing);
  });
}
