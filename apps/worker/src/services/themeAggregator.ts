import { FeedbackRepo } from "./feedbackRepo";

export class ThemeAggregator {
  constructor(private readonly repo: FeedbackRepo) {}

  async rebuild(days: number) {
    await this.repo.rebuildThemeDaily(days);
  }
}