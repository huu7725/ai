package com.mezon.backend.dto;

import java.util.List;

public record AIGeneratedQuestionRequest(
    List<QuestionFromAI> questions,
    Long subjectId
) {
    public record QuestionFromAI(
        String question,
        String subject,
        String topic,
        Integer difficulty,
        List<AnswerFromAI> answers,
        String explanation
    ) {}

    public record AnswerFromAI(
        String description,
        Boolean valid
    ) {}
}
