package com.mishiko.infrastructure.adapter.out.persistence.adapter;

import com.mishiko.domain.port.out.TransactionPort;
import org.springframework.stereotype.Component;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

import java.util.function.Supplier;

@Component
public class SpringTransactionAdapter implements TransactionPort {

    private final TransactionTemplate writeTemplate;
    private final TransactionTemplate readOnlyTemplate;

    public SpringTransactionAdapter(PlatformTransactionManager transactionManager) {
        this.writeTemplate = new TransactionTemplate(transactionManager);
        this.readOnlyTemplate = new TransactionTemplate(transactionManager);
        this.readOnlyTemplate.setReadOnly(true);
    }

    @Override
    public <T> T execute(Supplier<T> action) {
        return writeTemplate.execute(status -> action.get());
    }

    @Override
    public <T> T executeReadOnly(Supplier<T> action) {
        return readOnlyTemplate.execute(status -> action.get());
    }

    @Override
    public void executeVoid(Runnable action) {
        writeTemplate.executeWithoutResult(status -> action.run());
    }
}
